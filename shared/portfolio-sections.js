// Shared between the section router, browser metadata and GitHub Pages build.
export function portfolioSections(description) {
  return [
    {
      id: "home", path: "/", label: "Home",
      title: "Muhammad Hadi Yusufali | M Hadi",
      description,
    },
    {
      id: "work", path: "/work", label: "Work",
      title: "Selected work | Muhammad Hadi Yusufali",
      description: "Documentary films, editing tools and visual effects projects by Muhammad Hadi Yusufali, with his notes on how he made them.",
    },
    {
      id: "about", path: "/about", label: "About", canonicalPath: "/",
      title: "About Muhammad Hadi Yusufali | M Hadi",
      description: "How making a podcast about Muslims in the West led Bay Area filmmaker and creative engineer Muhammad Hadi Yusufali to sync. labs.",
    },
    {
      id: "experiences", path: "/experiences", label: "Experience",
      title: "Experience | Muhammad Hadi Yusufali",
      description: "Muhammad Hadi Yusufali’s work at sync. labs, Awaiten Films and Journey Tellers, and his background in editing and production.",
    },
    {
      id: "archives", path: "/archives", label: "Archives",
      title: "Archives | Muhammad Hadi Yusufali",
      description: "Browse Muhammad Hadi Yusufali’s writing, films, photography, podcast episodes and tools.",
    },
  ]
}
