// Generate PWA icons using sharp
const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

const publicDir = path.join(__dirname, '..', 'public');

// Create a simple icon with purple background and white "F" text
async function generateIcon(size, outputPath) {
  const svg = `
    <svg width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg">
      <rect width="${size}" height="${size}" fill="#9333ea" rx="${size * 0.2}"/>
      <text 
        x="${size / 2}" 
        y="${size * 0.65}" 
        font-family="Arial, sans-serif" 
        font-size="${size * 0.4}" 
        font-weight="bold" 
        fill="white" 
        text-anchor="middle"
        dominant-baseline="middle"
      >F</text>
    </svg>
  `;

  await sharp(Buffer.from(svg))
    .png()
    .toFile(outputPath);
  
  console.log(`✓ Generated ${outputPath}`);
}

async function generateIcons() {
  try {
    console.log('Generating PWA icons...\n');
    
    await generateIcon(192, path.join(publicDir, 'icon-192.png'));
    await generateIcon(512, path.join(publicDir, 'icon-512.png'));
    
    console.log('\n✅ PWA icons generated successfully!');
    console.log('Icons are ready in the /public folder.');
  } catch (error) {
    console.error('Error generating icons:', error);
    console.log('\nAlternative: Use an online tool like https://realfavicongenerator.net/');
  }
}

generateIcons();
