targetScope = 'resourceGroup'

@description('Prefijo único para nombres de recursos de Ditroy S.A.C.')
param projectPrefix string = 'ditroy'

@description('Región habilitada en la suscripción Azure for Students')
param location string = resourceGroup().location

var uniqueSuffix = uniqueString(resourceGroup().id)
var storageName = toLower('${projectPrefix}st${take(uniqueSuffix, 8)}')
var cosmosName = toLower('${projectPrefix}-cosmos-${take(uniqueSuffix, 6)}')
var funcAppName = toLower('${projectPrefix}-func-${take(uniqueSuffix, 6)}')
var appPlanName = toLower('${projectPrefix}-plan-consumption')
var appInsightsName = toLower('${projectPrefix}-appi-${take(uniqueSuffix, 6)}')

resource stAccount 'Microsoft.Storage/storageAccounts@2023-01-01' = {
  name: storageName
  location: location
  sku: { name: 'Standard_LRS' }
  kind: 'StorageV2'
  properties: {
    minimumTlsVersion: 'TLS1_2'
    allowBlobPublicAccess: false
    supportsHttpsTrafficOnly: true
  }
}

resource appInsights 'Microsoft.Insights/components@2020-02-02' = {
  name: appInsightsName
  location: location
  kind: 'web'
  properties: { Application_Type: 'web' }
}

resource hostingPlan 'Microsoft.Web/serverfarms@2023-01-01' = {
  name: appPlanName
  location: location
  sku: { name: 'Y1', tier: 'Dynamic' }
  properties: {}
}

resource funcApp 'Microsoft.Web/sites@2023-01-01' = {
  name: funcAppName
  location: location
  kind: 'functionapp'
  identity: { type: 'SystemAssigned' }
  properties: {
    serverFarmId: hostingPlan.id
    httpsOnly: true
    siteConfig: {
      nodeVersion: '~20'
      appSettings: [
        { name: 'FUNCTIONS_EXTENSION_VERSION', value: '~4' }
        { name: 'FUNCTIONS_WORKER_RUNTIME', value: 'node' }
        { name: 'APPLICATIONINSIGHTS_CONNECTION_STRING', value: appInsights.properties.ConnectionString }
      ]
    }
  }
}

resource cosmosAccount 'Microsoft.DocumentDB/databaseAccounts@2023-04-15' = {
  name: cosmosName
  location: location
  kind: 'GlobalDocumentDB'
  properties: {
    databaseAccountOfferType: 'Standard'
    capabilities: [{ name: 'EnableServerless' }]
    locations: [{ locationName: location, failoverPriority: 0, isZoneRedundant: false }]
  }
}

output functionAppName string = funcApp.name
output storageAccountName string = stAccount.name
output cosmosAccountName string = cosmosAccount.name
