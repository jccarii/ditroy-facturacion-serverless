targetScope = 'resourceGroup'

@description('Principal ID de la Managed Identity del Function App')
param functionPrincipalId string

@description('ID de recurso del Storage Account')
param storageAccountId string

@description('Nombre de la cuenta de Cosmos DB')
param cosmosAccountName string

@description('ID de recurso de la cuenta de Cosmos DB')
param cosmosAccountId string

var storageBlobDataContributorRoleId = subscriptionResourceId('Microsoft.Authorization/roleDefinitions', 'ba92f5b4-2d11-453d-a403-e9634791d87a')

var cosmosDataContributorRoleId = subscriptionResourceId('Microsoft.Authorization/roleDefinitions', '00000000-0000-0000-0000-000000000002')

resource cosmosAccountRef 'Microsoft.DocumentDB/databaseAccounts@2023-04-15' existing = {
  name: cosmosAccountName
}

resource storageRoleAssignment 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  name: guid(storageAccountId, functionPrincipalId, storageBlobDataContributorRoleId)
  scope: resourceGroup()
  properties: {
    roleDefinitionId: storageBlobDataContributorRoleId
    principalId: functionPrincipalId
    principalType: 'ServicePrincipal'
  }
}

resource cosmosDataPlaneAssignment 'Microsoft.DocumentDB/databaseAccounts/sqlRoleAssignments@2023-04-15' = {
  parent: cosmosAccountRef
  name: guid(cosmosAccountId, functionPrincipalId, cosmosDataContributorRoleId)
  properties: {
    roleDefinitionId: cosmosDataContributorRoleId
    principalId: functionPrincipalId
    scope: cosmosAccountId
  }
}
