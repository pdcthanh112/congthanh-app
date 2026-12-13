export const APP_CONFIG = {
  keycloak: {
    url: "http://localhost:8180",
    realm: "ecommerce",
    clientId: "backoffice-web",
  },

  apiBase: "/api/ecommerce",
  graphqlUrl: "/graphql",
  adminGraphqlUrl: "/admin/graphql",
} as const;
