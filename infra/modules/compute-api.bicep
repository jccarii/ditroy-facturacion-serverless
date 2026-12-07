targetScope = 'resourceGroup'

@description('Región de Azure')
param location string

@description('Nombre del Function App')
param functionAppName string

@description('Nombre del App Service Plan de consumo')
param hostingPlanName string

@description('Nombre de Application Insights')
param appInsightsName string

@description('Nombre del Storage Account asociado al runtime')
param storageAccountName string

@description('Endpoint de Cosmos DB')
param cosmosEndpoint string

@description('Nombre de base de datos en Cosmos DB')
param cosmosDatabase string = 'ditroy_db'

@description('Nombre de contenedor en Cosmos DB')
param cosmosContainer string = 'comprobantes'

resource appInsights 'Microsoft.Insights/components@2020-02-02' = {
  name: appInsightsName
  location: location
  kind: 'web'
  properties: {
    Application_Type: 'web'
  }
}

resource hostingPlan 'Microsoft.Web/serverfarms@2023-01-01' = {
  name: hostingPlanName
  location: location
  sku: {
    name: 'Y1'
    tier: 'Dynamic'
  }
  properties: {}
}

resource storageRef 'Microsoft.Storage/storageAccounts@2023-01-01' existing = {
  name: storageAccountName
}

resource functionApp 'Microsoft.Web/sites@2023-01-01' = {
  name: functionAppName
  location: location
  kind: 'functionapp'
  identity: {
    type: 'SystemAssigned'
  }
  properties: {
    serverFarmId: hostingPlan.id
    httpsOnly: true
    siteConfig: {
      nodeVersion: '~24'
      cors: {
        allowedOrigins: [
          'http://localhost:3000'
        ]
        supportCredentials: false
      }
      appSettings: [
        {
          name: 'AzureWebJobsStorage'
          value: 'DefaultEndpointsProtocol=https;AccountName=${storageRef.name};EndpointSuffix=${environment().suffixes.storage};AccountKey=${storageRef.listKeys().keys[0].value}'
        }
        {
          name: 'FUNCTIONS_EXTENSION_VERSION'
          value: '~4'
        }
        {
          name: 'FUNCTIONS_WORKER_RUNTIME'
          value: 'node'
        }
        {
          name: 'APPLICATIONINSIGHTS_CONNECTION_STRING'
          value: appInsights.properties.ConnectionString
        }
        {
          name: 'COSMOS_ENDPOINT'
          value: cosmosEndpoint
        }
        {
          name: 'COSMOS_DATABASE'
          value: cosmosDatabase
        }
        {
          name: 'COSMOS_CONTAINER'
          value: cosmosContainer
        }
      ]
    }
  }
}

output functionAppNameOut string = functionApp.name
output functionAppHostname string = functionApp.properties.defaultHostName
output principalId string = functionApp.identity.principalId
