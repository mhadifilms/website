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
      description: "Experiments and projects by Muhammad Hadi Yusufali, from matching film grain to making scanned books easier to read on a phone.",
    },
    {
      id: "about", path: "/about", label: "About", canonicalPath: "/",
      title: "About Muhammad Hadi Yusufali | M Hadi",
      description: "How wanting to dub his podcast into Arabic, Spanish and Urdu got Muhammad Hadi Yusufali interested in AI and brought him to sync. labs.",
    },
    {
      id: "experiences", path: "/experiences", label: "Experience",
      title: "Experience | Muhammad Hadi Yusufali",
      description: "Muhammad Hadi Yusufali’s work on innovation at sync. labs and his earlier work in production, at Awaiten Films and on Journey Tellers.",
    },
    {
      id: "archives", path: "/archives", label: "Archives",
      title: "Archives | Muhammad Hadi Yusufali",
      description: "Browse Muhammad Hadi Yusufali’s writing, films, photography, podcast episodes and tools.",
    },
  ]
}
