import type { Project } from "@/types";

/** Source: projects README §6. */
export const weatherwise: Project = {
  slug: "weatherwise",
  name: "WeatherWise",
  title: "Geolocation & Autocomplete Weather Dashboard",
  category: "API-Driven Dashboard",
  group: "Web Apps",
  status: "Complete",
  tagline:
    "Responsive React weather dashboard combining automatic browser geolocation, debounced global city search and 7-day forecasts.",
  description:
    "Responsive React weather dashboard featuring automatic geolocation, debounced global city search, live atmospheric metrics and a 7-day forecast.",
  role: "Built the entire dashboard — dual API integration, debounced city autocomplete, theme toggle and forecast components.",
  highlights: [
    "Geolocation → reverse geocoding → forecast pipeline on load",
    "300ms debounced global city autocomplete",
    "Six atmospheric metrics, sunrise/sunset and a 7-day forecast",
  ],
  stack: ["React", "Vite", "Tailwind CSS", "Axios"],
  tags: ["REST APIs", "Geolocation", "Light / Dark"],
  technologies: ["React", "Vite", "Tailwind CSS", "Axios", "JavaScript"],
  links: [
    {
      label: "Live Demo",
      href: "https://muhammadhussain29.github.io/WeatherWise",
      kind: "demo",
    },
    {
      label: "Source Code",
      href: "https://github.com/muhammadhussain29/WeatherWise",
      kind: "source",
    },
  ],
  visual: "weather",
  caseStudy: {
    overview:
      "A client-side React 18 weather dashboard that detects the user's location on load, supports debounced global city search, and renders current atmospheric metrics, sunrise and sunset times and a 7-day forecast in a light/dark interface.",
    problem:
      "Users want local weather immediately, without typing, plus a fast way to look up any other city. WeatherWise combines automatic location detection with quick global city lookup and multi-day forecasts.",
    objectives: [
      "Automatically detect the user's coordinates and resolve them to a city name via reverse geocoding.",
      "Provide responsive, debounced city autocomplete across global cities without spamming the weather API.",
      "Present atmospheric metrics and a 7-day forecast in an accessible, theme-toggleable interface.",
    ],
    solution:
      "WeatherWise chains the browser Geolocation API, the OpenCage Geocoding API (to turn coordinates into a city name) and the Yahoo Weather API via RapidAPI. Its search bar pairs use-debounce (300ms) with the country-state-city dataset for instant suggestions, while modular components present temperature, humidity, visibility, pressure, wind chill, wind direction and speed, and a 7-day outlook.",
    features: [
      "Automatic geolocation detection plus OpenCage reverse geocoding.",
      "300ms debounced city search with up to nine autocomplete suggestions and outside-click dismissal.",
      "Current weather summary with animated weather icons and six metric cards.",
      "Location and astronomy panel with city, region, country, live date/time, sunrise and sunset.",
      "7-day forecast grid with daily highs, lows and conditions.",
      "Light/dark mode toggle and a full-screen loading overlay.",
    ],
    techGroups: [
      { label: "Frontend", items: ["React 18", "Tailwind CSS", "JavaScript (JSX)"] },
      { label: "Libraries", items: ["Axios", "use-debounce", "country-state-city", "lucide-react"] },
      { label: "APIs", items: ["Browser Geolocation API", "OpenCage Geocoding API", "Yahoo Weather API (RapidAPI)"] },
      { label: "Tooling", items: ["Vite", "ESLint", "gh-pages"] },
    ],
    architecture: [
      "A unidirectional React component tree: App manages weather, theme and loading state and passes props down to Navbar, Body, Main, WeatherBox, LocationDetails, Weekly, WeeklyCard and Loader.",
      "Parameterised WeatherBox and WeeklyCard components render metrics and forecast days uniformly.",
    ],
    implementation: [
      "City.getAllCities() is memoised with useMemo and paired with a 300ms useDebounce hook to keep filtering responsive.",
      "Browser geolocation → OpenCage reverse geocoding → Yahoo Weather requests are chained so local weather appears as soon as permission is granted.",
      "Client-side city data gives instant suggestions before any weather request is dispatched.",
    ],
    contributions: [
      "Built the entire React weather dashboard.",
      "Integrated the OpenCage and Yahoo Weather APIs.",
      "Implemented the debounced city autocomplete, theme toggle and responsive forecast components.",
    ],
    challenges: [
      "Preventing excessive API calls while typing, through debouncing.",
      "Dismissing the autocomplete dropdown cleanly on outside clicks.",
    ],
    achievements: [
      "Browser geolocation, reverse geocoding and a weather API unified into a single forecast workflow.",
      "Debounced global city autocomplete using useMemo and use-debounce.",
      "A responsive 7-day forecast grid and six-metric dashboard with light/dark switching.",
    ],
    gallery: [
      {
        src: "/projects/weatherwise/screenshots/current-weather.png",
        alt: "WeatherWise dashboard for London with current temperature, conditions, six weather metrics and location info",
        width: 2160,
        height: 1350,
      },
      {
        src: "/projects/weatherwise/screenshots/city-search-suggestions.png",
        alt: "City search with instant suggestions from the country-state-city dataset",
        width: 2160,
        height: 1350,
      },
      {
        src: "/projects/weatherwise/screenshots/dark-mode.png",
        alt: "Dark mode version of the current weather and location panels",
        width: 2160,
        height: 1350,
      },
      {
        src: "/projects/weatherwise/screenshots/forecast-dark.png",
        alt: "Forecast grid of daily highs, lows and conditions in dark mode",
        width: 2160,
        height: 1350,
      },
      {
        src: "/projects/weatherwise/screenshots/full-dashboard.png",
        alt: "Full WeatherWise page in light mode, from the search bar to the forecast",
        width: 2160,
        height: 2448,
      },
      {
        src: "/projects/weatherwise/screenshots/mobile-current.png",
        alt: "Mobile layout showing the stacked search bar, theme toggle and current weather for Tokyo",
        width: 1170,
        height: 2532,
      },
    ],
    video: {
      src: "/projects/weatherwise/videos/demo.mp4",
      poster: "/projects/weatherwise/videos/poster.png",
      description:
        "Walkthrough of WeatherWise: searching for London, scrolling through the metrics and forecast, switching to dark mode, then searching for Tokyo and Karachi. Weather data is live from the Yahoo Weather API at the time of recording.",
      width: 1280,
      height: 720,
    },
  },
};
