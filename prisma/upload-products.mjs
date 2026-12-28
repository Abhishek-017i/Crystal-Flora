import fs from 'node:fs'
import path from 'node:path'
import { v2 as cloudinary } from 'cloudinary'
import { PrismaClient } from '@prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'

// Load .env manually without adding dotenv
function loadEnv() {
  const envPath = path.join(process.cwd(), '.env')
  if (!fs.existsSync(envPath)) return
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/)
  for (const line of lines) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const eqIndex = trimmed.indexOf('=')
    if (eqIndex === -1) continue
    const key = trimmed.slice(0, eqIndex).trim()
    let val = trimmed.slice(eqIndex + 1).trim()
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1)
    }
    if (!process.env[key]) process.env[key] = val
  }
}

loadEnv()

const requiredVars = [
  'DATABASE_URL',
  'CLOUDINARY_CLOUD_NAME',
  'CLOUDINARY_API_KEY',
  'CLOUDINARY_API_SECRET',
]
for (const v of requiredVars) {
  if (!process.env[v]) {
    console.error(`Missing required env var: ${v}`)
    process.exit(1)
  }
}

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
})

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL })
const prisma = new PrismaClient({ adapter })

async function main() {
  const imagesDir = path.join(process.cwd(), 'product images')
  const files = fs
    .readdirSync(imagesDir)
    .filter((f) => /\.(jpe?g|png|webp)$/i.test(f))
    .sort()

  console.log(`Found ${files.length} images in "product images".`)

  let category = await prisma.category.findFirst({ orderBy: { name: 'asc' } })
  if (!category) {
    category = await prisma.category.create({
      data: { name: 'All Products', slug: 'all-products' },
    })
    console.log(`Created default category: ${category.name}`)
  } else {
    console.log(`Using category: ${category.name} (${category.slug})`)
  }

  let seller = await prisma.seller.findFirst({ orderBy: { createdAt: 'asc' } })
  if (!seller) {
    seller = await prisma.seller.create({
      data: {
        name: 'Crystal Flora',
        email: 'seller@crystalflora.in',
      },
    })
    console.log(`Created default seller: ${seller.name}`)
  } else {
    console.log(`Using seller: ${seller.name}`)
  }

  let uploaded = 0
  let skipped = 0
  let failed = 0

  for (const file of files) {
    const code = path.parse(file).name // e.g. "001"
    const productName = `Crystal Flora Item ${code}`

    const existing = await prisma.product.findFirst({
      where: { name: productName },
    })
    if (existing) {
      skipped++
      continue
    }

    const filePath = path.join(imagesDir, file)
    try {
      const result = await cloudinary.uploader.upload(filePath, {
        folder: 'crystalfloraa/products',
        public_id: `product-${code}`,
        overwrite: false,
        unique_filename: false,
        resource_type: 'image',
      })

      const url = result.secure_url

      await prisma.product.create({
        data: {
          name: productName,
          description:
            'Handcrafted Crystal Flora product. Details and pricing can be updated from the Admin Panel.',
          price: 500,
          stock: 10,
          isInStock: true,
          weightGrams: 200,
          categoryId: category.id,
          sellerId: seller.id,
          images: [url],
          productImages: {
            create: [{ url, isPrimary: true }],
          },
        },
      })

      uploaded++
      if (uploaded % 10 === 0 || uploaded === files.length) {
        console.log(`Progress: ${uploaded} uploaded, ${skipped} skipped, ${failed} failed`)
      }
    } catch (err) {
      failed++
      console.error(`Failed on ${file}:`, err?.message || err)
    }
  }

  console.log(`\nDONE! Uploaded: ${uploaded}, Skipped: ${skipped}, Failed: ${failed}`)
}

main()
  .catch((err) => {
    console.error('Fatal error:', err)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
