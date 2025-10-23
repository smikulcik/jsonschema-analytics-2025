#!/usr/bin/env node

const fs = require('fs')
const path = require('path')
const yaml = require('js-yaml')

const jsonSchemaKeywords = [
  // Core vocabulary
  "$schema",
  "$id",
  "$ref",
  "$anchor",
  "$defs",
  "$vocabulary",
  "$comment",
  "$dynamicRef",
  "$dynamicAnchor",

  // Validation vocabulary (any type)
  "type",
  "enum",
  "const",

  // Validation vocabulary (numeric)
  "multipleOf",
  "maximum",
  "exclusiveMaximum",
  "minimum",
  "exclusiveMinimum",

  // Validation vocabulary (string)
  "maxLength",
  "minLength",
  "pattern",

  // Validation vocabulary (array)
  "maxItems",
  "minItems",
  "uniqueItems",
  "maxContains",
  "minContains",
  "contains",
  "prefixItems",
  "items",

  // Validation vocabulary (object)
  "maxProperties",
  "minProperties",
  "required",
  "properties",
  "patternProperties",
  "additionalProperties",
  "dependentRequired",
  "dependentSchemas",
  "propertyNames",

  // Applicator vocabulary
  "allOf",
  "anyOf",
  "oneOf",
  "not",
  "if",
  "then",
  "else",
  "unevaluatedItems",
  "unevaluatedProperties",

  // Annotation vocabulary
  "title",
  "description",
  "default",
  "deprecated",
  "readOnly",
  "writeOnly",
  "examples",

  // Format vocabulary
  "format",

  // Content vocabulary
  "contentEncoding",
  "contentMediaType",
  "contentSchema",
]

const walk = function (obj, fn) {
  switch (typeof obj) {
    case 'object':
      // nothing to do with nulls
      if (obj === null) {
        fn(null, obj)
        return
      }
      // dive into each array
      if (Array.isArray(obj)) {
        for (let i = 0; i < obj.length; i++) {
          fn(i, obj[i])
          walk(obj[i], fn)
        }
      }
      // dive into each object
      for (const [key, value] of Object.entries(obj)) {
        fn(key, value)
        walk(value, fn)
      }
      break
    default:
      fn(null, obj)
  }
}

async function main(){
  const outDir = path.join(__dirname, 'output')
  const schemasDir = path.join(outDir, 'schemas')

  const schemas = await fs.promises.readdir(schemasDir)
  let totalSchemas = 0
  let schemaVersions = {}
  let keywords = {}
  for (const schemaFile of schemas){
    const schemaPath = path.join(outDir, 'schemas', schemaFile)
    let schema
    try{
      if (schemaFile.endsWith('.yaml') || schemaFile.endsWith('.yml')) {
        schema = yaml.load(await fs.promises.readFile(schemaPath))
      } else if (schemaFile.endsWith('.json')){
        schema = JSON.parse(await fs.promises.readFile(schemaPath))
      } else {
        // try parsing as JSON
        schema = JSON.parse(await fs.promises.readFile(schemaPath))
      }
    }catch(e){
      console.log(`Failed to parse ${schemaPath}`)
      continue
    }
    // do data collection
    totalSchemas++

    const schemaVersion = (schema.$schema || 'no schema version').replace(/[#\/]$/, '').replace(/^https/, 'http')
    schemaVersions[schemaVersion] = (schemaVersions[schemaVersion] || 0) +1 

    
    walk(schema, (keyOrIdx, value)=>{
      if (jsonSchemaKeywords.indexOf(keyOrIdx) >= 0){
        keywords[keyOrIdx] = (keywords[keyOrIdx] || 0) +1
      }
      if (`${keyOrIdx}`.startsWith('x-')){
        keywords['x-'] = (keywords['x-'] || 0) +1
      }
    })
  }

  await fs.promises.writeFile(path.join(outDir, 'report.json'), JSON.stringify({
    retrievedAt: new Date().toISOString(),
    totalSchemas,
    schemaVersions,
    keywords: Object.entries(keywords).sort((a,b)=>(b[1] - a[1])).reduce((acc, [key, value])=>(acc[key] = value, acc), {})
  }, null, 2))
}


main()