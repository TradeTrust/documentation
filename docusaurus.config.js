require("dotenv").config();

// netlify.toml sets APP_ENV for develop and deploy previews. Anything else is a production build.
const IS_DEVELOPMENT = process.env.APP_ENV === "development";

const GA_MEASUREMENT_ID = "G-Z4JTBB0GN7";

// Each environment searches its own Algolia app. Only a production build falls back to the production app and index:
// a development build that is missing a value is built without search instead.
const algolia = {
  appId: process.env.ALGOLIA_APP_ID || (IS_DEVELOPMENT ? undefined : "6DNGPTCB04"),
  apiKey: process.env.ALGOLIA_SEARCH_API_KEY,
  indexName: process.env.ALGOLIA_INDEX_NAME || (IS_DEVELOPMENT ? undefined : "tradetrust"),
  algoliaOptions: {},
};
const HAS_SEARCH = !IS_DEVELOPMENT || Boolean(algolia.appId && algolia.apiKey && algolia.indexName);
if (!HAS_SEARCH) {
  console.warn("Search is off: set ALGOLIA_APP_ID, ALGOLIA_SEARCH_API_KEY and ALGOLIA_INDEX_NAME to turn it on.");
}

const siteConfig = {
  title: "TradeTrust Documentation",
  tagline:
    "Integrate TradeTrust framework in your apps to future-ready your digital infrastructure for electronic trade documents.",
  url: IS_DEVELOPMENT ? "https://docs.dev.tradetrust.io" : "https://www.tradetrust.io",
  noIndex: IS_DEVELOPMENT, // keep the dev copy of the docs out of search engines
  baseUrl: "/",
  projectName: "website",
  organizationName: "IMDA",
  favicon: "img/favicon.svg",
  stylesheets: ["https://fonts.googleapis.com/css2?family=Ubuntu:wght@400;700&display=swap"],
  plugins: [require.resolve("./docusaurus-plugin/src")], // monkey patch webpack config -> https://docusaurus.io/docs/next/api/plugin-methods/lifecycle-apis#configureWebpack
  themes: ["@docusaurus/theme-mermaid"],
  markdown: {
    mermaid: true,
  },
  onBrokenLinks: "warn",
  headTags: [
    {
      tagName: "meta",
      attributes: {
        name: "algolia-site-verification",
        content: "272AFA3283E853CB", // Replace with your actual user ID
      },
    },
  ],
  presets: [
    [
      "@docusaurus/preset-classic",
      {
        docs: {
          path: "./docs",
          sidebarPath: require.resolve("./sidebars.json"),
          sidebarCollapsible: true,
          editUrl: "https://github.com/tradetrust/documentation/edit/master/",
          lastVersion: "current",
          versions: {
            current: {
              label: "5.x",
            },
          },
        },
        theme: {
          customCss: [require.resolve("./src/css/custom.css"), require.resolve("./src/css/tailwind.css")],
        },
        // The measurement ID is production's, so dev visits must not be sent to it.
        gtag: IS_DEVELOPMENT ? undefined : { trackingID: GA_MEASUREMENT_ID },
      },
    ],
  ],
  themeConfig: {
    navbar: {
      logo: {
        alt: "TradeTrust Logo",
        src: "img/logo/logo-tt-full.svg",
        srcDark: "img/logo/logo-tt-full.svg",
      },
      items: [
        { to: "docs/4.x/getting-started", label: "Getting Started", className: "navbar-item-getting-started" },
        { to: "docs/4.x/tutorial/introduction", label: "Tutorial", className: "navbar-item-tutorial" },
        { to: "docs/4.x/topics/introduction/what-is-tradetrust", label: "Topics", className: "navbar-item-topics" },
        {
          to: "docs/4.x/reference/tradetrust-website/overview",
          label: "References",
          className: "navbar-item-references",
        },
        {
          to: IS_DEVELOPMENT ? "https://gallery.dev.tradetrust.io/" : "https://gallery.tradetrust.io/",
          label: "Gallery",
          className: "navbar-item-gallery",
        },
        { to: "https://toolkit.openattestation.com/", label: "Tools", className: "navbar-item-tools" },
        {
          type: "docsVersionDropdown",
          position: "right",
          dropdownActiveClassDisabled: true,
          dropdownItemsAfter: [
            {
              type: "html",
              value: '<hr class="dropdown-separator">',
            },
          ],
        },
      ],
    },
    footer: {
      links: [
        {
          items: [
            {
              html: `<a href="https://www.tradetrust.io" target="_blank" rel="noreferrer noopener"><img src="/img/logo/logo-tt-full.svg" alt="TradeTrust Logo" style="max-width: 142px;" /></a>`,
            },
          ],
        },
        {
          title: "Source Code",
          items: [
            {
              href: "https://github.com/TradeTrust",
              label: "Github",
            },
          ],
        },
        {},
        {},
      ],
      copyright: `Copyright © ${new Date().getFullYear()} TradeTrust`,
    },
    algolia: HAS_SEARCH ? algolia : undefined,
    prism: {
      theme: require("prism-react-renderer").themes.nightOwl,
    },
  },
  customFields: {
    GA_MEASUREMENT_ID,
  },
};

module.exports = siteConfig;
