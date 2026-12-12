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
      description: "Muhammad Hadi Yusufali’s work across film and TV production, AI research, film, photography and writing, including sync. productions, react-1, onegrain, Awaiten Films and Creative Chaos.",
    },
    {
      id: "about", path: "/about", label: "About", canonicalPath: "/",
      title: "About Muhammad Hadi Yusufali | M Hadi",
      description: "How Muhammad Hadi Yusufali went from making videos in high school to Head of Innovation at sync. labs.",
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
