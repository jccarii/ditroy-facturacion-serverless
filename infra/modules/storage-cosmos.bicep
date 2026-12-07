targetScope = 'resourceGroup'

@description('Región de Azure')
param location string

@description('Nombre del Storage Account (3-24 caracteres minúsculos/números)')
param storageAccountName string

@description('Nombre de la cuenta de Cosmos DB')
param cosmosAccountName string

@description('Nombre de la base de datos')
param databaseName string = 'ditroy_db'

@description('Nombre del contenedor de comprobantes')
param containerName string = 'comprobantes'

resource storageAccount 'Microsoft.Storage/storageAccounts@2023-01-01' = {
  name: storageAccountName
  location: location
  sku: {
    name: 'Standard_LRS'
  }
  kind: 'StorageV2'
  properties: {
    minimumTlsVersion: 'TLS1_2'
    allowBlobPublicAccess: false
    supportsHttpsTrafficOnly: true
  }
}

resource blobService 'Microsoft.Storage/storageAccounts/blobServices@2023-01-01' = {
  parent: storageAccount
  name: 'default'
}

resource xmlContainer 'Microsoft.Storage/storageAccounts/blobServices/containers@2023-01-01' = {
  parent: blobService
  name: 'comprobantes-xml'
  properties: {
    publicAccess: 'None'
  }
}

resource cosmosAccount 'Microsoft.DocumentDB/databaseAccounts@2023-04-15' = {
  name: cosmosAccountName
  location: location
  kind: 'GlobalDocumentDB'
  properties: {
    databaseAccountOfferType: 'Standard'
    locations: [
      {
        locationName: location
        failoverPriority: 0
        isZoneRedundant: false
      }
    ]
    capabilities: [
      {
        name: 'EnableServerless'
      }
    ]
  }
}

resource cosmosDb 'Microsoft.DocumentDB/databaseAccounts/sqlDatabases@2023-04-15' = {
  parent: cosmosAccount
  name: databaseName
  properties: {
    resource: {
      id: databaseName
    }
  }
}

resource comprobantesContainer 'Microsoft.DocumentDB/databaseAccounts/sqlDatabases/containers@2023-04-15' = {
  parent: cosmosDb
  name: containerName
  properties: {
    resource: {
      id: containerName
      partitionKey: {
        paths: [
          '/localId'
        ]
        kind: 'Hash'
      }
    }
  }
}

output storageAccountId string = storageAccount.id
output storageAccountNameOut string = storageAccount.name
output cosmosAccountId string = cosmosAccount.id
output cosmosAccountNameOut string = cosmosAccount.name
output cosmosEndpoint string = cosmosAccount.properties.documentEndpoint
