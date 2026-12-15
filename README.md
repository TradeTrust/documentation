# Website

This website is built using [Docusaurus 2](https://v2.docusaurus.io/), a modern static website generator.

## Environments and release flow

| Branch    | Environment | URL                            |
| --------- | ----------- | ------------------------------ |
| `master`  | Production  | https://docs.tradetrust.io     |
| `develop` | Development | https://docs.dev.tradetrust.io |

1. Branch from `develop` and open a pull request into `develop`. Its deploy preview uses the development settings.
2. Merging deploys the development environment.
3. To release, open a pull request from `develop` into `master`. Merging deploys production.

`netlify.toml` selects the environment by setting `APP_ENV`. Without it, every build is a production build. A development build links to the dev gallery, sends no analytics and asks search engines not to index it. The documentation content is the same in both.

## Installation

```
npm install
```

## Local Development

```
npm run start
```

This command starts a local development server and open up a browser window. Most changes are reflected live without having to restart the server.

## Build

```
npm run build
```

This command generates static content into the `build` directory and can be served using any static contents hosting service.

## Env

Every build needs these two variables for search. Their names are the same in every environment, and each Netlify site sets its own Algolia app's values. The index is called `tradetrust` in both apps.

| Variable                 | Value                                                                           |
| ------------------------ | ------------------------------------------------------------------------------- |
| `ALGOLIA_APP_ID`         | The Algolia app's ID                                                            |
| `ALGOLIA_SEARCH_API_KEY` | The app's search-only key. It ends up in the public page, so never an admin key |

A build fails and names the variable if one is missing. On the production site, set the production values for the Production context only and the development values for Deploy Previews, so that previews don't search the production app.

To build locally, copy `.env.example` to `.env`. For the real keys, check with any of the devs.
