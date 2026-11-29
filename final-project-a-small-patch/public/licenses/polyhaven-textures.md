# Poly Haven textures used in A Small Patch

These are genuine photographed/scanned Poly Haven materials, downloaded from
the official URLs resolved by the provider's `/files/{asset_id}` metadata.
The source materials are [CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/),
as stated in [Poly Haven's asset license](https://polyhaven.com/license).
Attribution is included voluntarily for traceability. Only these three texture
sets were downloaded; no third-party model geometry is included in this record.

| Scene use | Original material | Authors |
| --- | --- | --- |
| Soil | [Forest Ground 04](https://polyhaven.com/a/forest_ground_04) | Rob Tuytel (photography, processing); Rico Cilliers (minor adjustment) |
| Weathered timber | [Wood Planks Grey](https://polyhaven.com/a/wood_planks_grey) | Rob Tuytel |
| Rough masonry | [Old Stone Wall](https://polyhaven.com/a/old_stone_wall) | Charlotte Baglioni |

## Transformations and rendering

Source maps were decoded as RGB, resized with Lanczos to 1024x1024 for albedo
and 512x512 for normal/ARM, and encoded as WebP. Albedo and normal maps use the
explicit lossy qualities in the manifest; ARM is lossless. No generated texture,
painted-over detail, extra lighting, hue change, or normal-Y flip was added.

Albedo is sRGB color data. Normal and ARM are non-color/linear data. The normal
maps use Poly Haven's OpenGL convention. ARM channels are red = ambient
occlusion, green = roughness, blue = metallic; the same ARM texture can be bound
to those three material slots. Texture tiling and any color tint are scene code,
not changes to these delivered files.

The website serves the prepared files locally and does not query the Poly Haven
API at runtime. The preparation request used a named User-Agent. Metadata,
original downloaded-file hashes, output hashes, exact byte counts, and conversion
settings follow so the files can be audited and reproduced.

## Download and transformation manifest

```json
{
  "preparedAtUTC": "2026-11-28T07:08:32.312310+00:00",
  "license": "CC0 1.0 Universal",
  "licenseURL": "https://creativecommons.org/publicdomain/zero/1.0/",
  "providerLicenseURL": "https://polyhaven.com/license",
  "assets": [
    {
      "assetID": "forest_ground_04",
      "title": "Forest Ground 04",
      "authors": [
        "Rob Tuytel (photography, processing)",
        "Rico Cilliers (minor adjustment)"
      ],
      "assetURL": "https://polyhaven.com/a/forest_ground_04",
      "filesMetadataURL": "https://api.polyhaven.com/files/forest_ground_04",
      "filesMetadataSHA256": "2d591a0413dbbff2d2aa87d7a4fae00bd5c353edb4923aedd443efbc4c691156",
      "maps": [
        {
          "role": "albedo",
          "sourceMetadataKey": "Diffuse",
          "sourceURL": "https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/forest_ground_04/forest_ground_04_diff_1k.jpg",
          "sourceDimensions": [
            1024,
            1024
          ],
          "sourceBytes": 1113899,
          "sourceSHA256": "50a4dda30875020c64385261aa7e00e2155b592302fa6794165f58fae73cbd2c",
          "deliveredPath": "/textures/soil-albedo.webp",
          "deliveredDimensions": [
            1024,
            1024
          ],
          "deliveredBytes": 363470,
          "deliveredSHA256": "802a8fcf68207fa4ede1aae8afd7a58325510df79dc5f5245da2e7f8f274ca62",
          "transformation": {
            "resize": "Lanczos",
            "mode": "RGB",
            "format": "WebP",
            "lossless": false,
            "quality": 84,
            "method": 6
          }
        },
        {
          "role": "normal",
          "sourceMetadataKey": "nor_gl",
          "sourceURL": "https://dl.polyhaven.org/file/ph-assets/Textures/png/1k/forest_ground_04/forest_ground_04_nor_gl_1k.png",
          "sourceDimensions": [
            1024,
            1024
          ],
          "sourceBytes": 2537954,
          "sourceSHA256": "dc30ffdf75d28b2f02831201b377cf8cce4594d86bbcf46ba711dfcd35a5fcf0",
          "deliveredPath": "/textures/soil-normal.webp",
          "deliveredDimensions": [
            512,
            512
          ],
          "deliveredBytes": 159988,
          "deliveredSHA256": "b0081d339d7336ba2e28b205761617a7f972cc087c819c33eb9c86bb3e9d1875",
          "transformation": {
            "resize": "Lanczos",
            "mode": "RGB",
            "format": "WebP",
            "lossless": false,
            "quality": 95,
            "method": 6
          }
        },
        {
          "role": "arm",
          "sourceMetadataKey": "arm",
          "sourceURL": "https://dl.polyhaven.org/file/ph-assets/Textures/png/1k/forest_ground_04/forest_ground_04_arm_1k.png",
          "sourceDimensions": [
            1024,
            1024
          ],
          "sourceBytes": 1729224,
          "sourceSHA256": "a0e81793c4bed7fcc05b6305eb2f43e7eeaceb8b1acb4e62bdf30562f7412022",
          "deliveredPath": "/textures/soil-arm.webp",
          "deliveredDimensions": [
            512,
            512
          ],
          "deliveredBytes": 320920,
          "deliveredSHA256": "b4cb07337661ed8f432a4b19eebcb0c2db08bce26da52d0d48d7b8d843184449",
          "transformation": {
            "resize": "Lanczos",
            "mode": "RGB",
            "format": "WebP",
            "lossless": true,
            "method": 6
          }
        }
      ]
    },
    {
      "assetID": "wood_planks_grey",
      "title": "Wood Planks Grey",
      "authors": [
        "Rob Tuytel"
      ],
      "assetURL": "https://polyhaven.com/a/wood_planks_grey",
      "filesMetadataURL": "https://api.polyhaven.com/files/wood_planks_grey",
      "filesMetadataSHA256": "2e9310f310cf0544d7a75a91290af2d6a361265222ac007b94b36b0ad27dabff",
      "maps": [
        {
          "role": "albedo",
          "sourceMetadataKey": "Diffuse",
          "sourceURL": "https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/wood_planks_grey/wood_planks_grey_diff_1k.jpg",
          "sourceDimensions": [
            1024,
            1024
          ],
          "sourceBytes": 228279,
          "sourceSHA256": "d758be23e8fe7bfbd73bc4ab257cfd59406e1835f6557c12a67cd4fdb15de0d8",
          "deliveredPath": "/textures/wood-albedo.webp",
          "deliveredDimensions": [
            1024,
            1024
          ],
          "deliveredBytes": 168700,
          "deliveredSHA256": "529645d9e60399ad3f6685a89b0583ac2a23f66596fa4f204ff8a1078dc4bbe7",
          "transformation": {
            "resize": "Lanczos",
            "mode": "RGB",
            "format": "WebP",
            "lossless": false,
            "quality": 84,
            "method": 6
          }
        },
        {
          "role": "normal",
          "sourceMetadataKey": "nor_gl",
          "sourceURL": "https://dl.polyhaven.org/file/ph-assets/Textures/png/1k/wood_planks_grey/wood_planks_grey_nor_gl_1k.png",
          "sourceDimensions": [
            1024,
            1024
          ],
          "sourceBytes": 5350344,
          "sourceSHA256": "a9f2ad602eca2d59e84f203b1087e819e62ae517532bb25f7eb02a13c826e08b",
          "deliveredPath": "/textures/wood-normal.webp",
          "deliveredDimensions": [
            512,
            512
          ],
          "deliveredBytes": 61726,
          "deliveredSHA256": "285be4be586d1db358e78d140cff9e9e13bcd7256c10708e8a4eeb3bde3552af",
          "transformation": {
            "resize": "Lanczos",
            "mode": "RGB",
            "format": "WebP",
            "lossless": false,
            "quality": 95,
            "method": 6
          }
        },
        {
          "role": "arm",
          "sourceMetadataKey": "arm",
          "sourceURL": "https://dl.polyhaven.org/file/ph-assets/Textures/png/1k/wood_planks_grey/wood_planks_grey_arm_1k.png",
          "sourceDimensions": [
            1024,
            1024
          ],
          "sourceBytes": 3281348,
          "sourceSHA256": "9b81e9a0b4f9db0a920c4c2ce8ff13e0411b3624d4de455acdabe41e3fafe20e",
          "deliveredPath": "/textures/wood-arm.webp",
          "deliveredDimensions": [
            512,
            512
          ],
          "deliveredBytes": 182720,
          "deliveredSHA256": "f2d311a4cd23fd095666767eb209077afa3fd2fd9462bb5cf0d7bc806b987b75",
          "transformation": {
            "resize": "Lanczos",
            "mode": "RGB",
            "format": "WebP",
            "lossless": true,
            "method": 6
          }
        }
      ]
    },
    {
      "assetID": "old_stone_wall",
      "title": "Old Stone Wall",
      "authors": [
        "Charlotte Baglioni"
      ],
      "assetURL": "https://polyhaven.com/a/old_stone_wall",
      "filesMetadataURL": "https://api.polyhaven.com/files/old_stone_wall",
      "filesMetadataSHA256": "22ebe5b3c4fab7137ac3d5ace3e0f8db87424c3c46261b06fab8635e3881e8fe",
      "maps": [
        {
          "role": "albedo",
          "sourceMetadataKey": "Diffuse",
          "sourceURL": "https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/old_stone_wall/old_stone_wall_diff_1k.jpg",
          "sourceDimensions": [
            1024,
            1024
          ],
          "sourceBytes": 880453,
          "sourceSHA256": "76210155ce0a17f006664f602305583e145a8a00be77bea8a0e3341df5148710",
          "deliveredPath": "/textures/stone-albedo.webp",
          "deliveredDimensions": [
            1024,
            1024
          ],
          "deliveredBytes": 239582,
          "deliveredSHA256": "c5ba2d32d64a3d395e0009ad966224ae377c57732c44d2b68bec47c21d54d80b",
          "transformation": {
            "resize": "Lanczos",
            "mode": "RGB",
            "format": "WebP",
            "lossless": false,
            "quality": 84,
            "method": 6
          }
        },
        {
          "role": "normal",
          "sourceMetadataKey": "nor_gl",
          "sourceURL": "https://dl.polyhaven.org/file/ph-assets/Textures/png/1k/old_stone_wall/old_stone_wall_nor_gl_1k.png",
          "sourceDimensions": [
            1024,
            1024
          ],
          "sourceBytes": 5848065,
          "sourceSHA256": "c1ea1c10d5de8ee2a38b94364b9e38c397e374f17c248971464350a40984150d",
          "deliveredPath": "/textures/stone-normal.webp",
          "deliveredDimensions": [
            512,
            512
          ],
          "deliveredBytes": 155986,
          "deliveredSHA256": "01acfff934a3198c5ca5de7d0ee27005bb65003f588ffb9ac7983791dd83de6b",
          "transformation": {
            "resize": "Lanczos",
            "mode": "RGB",
            "format": "WebP",
            "lossless": false,
            "quality": 95,
            "method": 6
          }
        },
        {
          "role": "arm",
          "sourceMetadataKey": "arm",
          "sourceURL": "https://dl.polyhaven.org/file/ph-assets/Textures/png/1k/old_stone_wall/old_stone_wall_arm_1k.png",
          "sourceDimensions": [
            1024,
            1024
          ],
          "sourceBytes": 3931353,
          "sourceSHA256": "a006f78f4d828429b0615c2852f8ddeceb9748d7ee503d1bdaaeae1a537de03d",
          "deliveredPath": "/textures/stone-arm.webp",
          "deliveredDimensions": [
            512,
            512
          ],
          "deliveredBytes": 199676,
          "deliveredSHA256": "9bb68d5e9b365e1e1e646425dd5408ef1edfcea3849037016ff1492ef8ffdf62",
          "transformation": {
            "resize": "Lanczos",
            "mode": "RGB",
            "format": "WebP",
            "lossless": true,
            "method": 6
          }
        }
      ]
    }
  ],
  "totalDeliveredBytes": 1852768
}
```
