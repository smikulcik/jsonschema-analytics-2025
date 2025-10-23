#!/usr/bin/env node

const { Axios } = require("axios")
const fs = require('fs')
const path = require('path');
const yaml = require('js-yaml')


async function main() {
  const a = new Axios()

  const schemaDir = path.join(__dirname, 'output', 'schemas')
  await fs.promises.mkdir(schemaDir, { recursive: true })

  const catalogResp = await a.get('https://www.schemastore.org/api/json/catalog.json')
  await fs.promises.writeFile(path.join(__dirname, 'output', 'catalog.json'), catalogResp.data)
  const catalog = JSON.parse(catalogResp.data)
  console.log(`Found ${catalog.schemas.length} schemas`)
  for (let i = 0; i < catalog.schemas.length; i++){
    const schemaFile = path.join(schemaDir, `${i}_${path.basename(catalog.schemas[i].url)}`)
    if (fs.existsSync(schemaFile)) continue
    
    let jsonSchema
    try {
      jsonSchema = await a.get(catalog.schemas[i].url)
      if (catalog.schemas[i].url.endsWith('.json')){
        JSON.parse(jsonSchema.data) // make sure it's JSON
      }
      if (catalog.schemas[i].url.endsWith('.yaml') || catalog.schemas[i].url.endsWith('.yml')) {
        yaml.load(jsonSchema.data) // make sure it's YAML
      }
    }catch(e){
      console.log(`Failed to download ${catalog.schemas[i].url}: ${e.message}`)
      continue
    }
    await fs.promises.writeFile(schemaFile, jsonSchema.data)
  }
}

main()