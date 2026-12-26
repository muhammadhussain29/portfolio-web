import type { Project } from "@/types";

/** Source: the WeatherWise repository. */
export const weatherwise: Project = {
  slug: "weatherwise",
  name: "WeatherWise",
  title: "City Weather Dashboard with an Hourly Chart",
  category: "API-Driven Dashboard",
  group: "Web Apps",
  status: "Complete",
  tagline:
    "Responsive React weather dashboard with location detection, city search, a 24-hour temperature chart and a 7-day forecast.",
  description:
    "React weather dashboard for any city, with current conditions, an interactive 24-hour temperature chart and a 7-day forecast.",
  role: "Designed and built the whole dashboard: API requests, city search, SVG chart, themes and saved settings.",
  highlights: [
    "Finds your location, then remembers the last city you picked",
    "24-hour SVG chart that works with a mouse, finger or arrow keys",
    "Weather panel that takes the colour of the sky, by day or night",
  ],
  stack: ["React", "Vite", "Tailwind CSS", "Open-Meteo API"],
  tags: ["REST APIs", "Geolocation", "Light / Dark"],
  technologies: ["React", "Vite", "Tailwind CSS", "JavaScript"],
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
      "A client-side React 18 weather dashboard. It finds the visitor's location or lets them search for a city, then shows current conditions, the next 24 hours and a 7-day forecast in a light or dark theme.",
    problem:
      "People want the weather where they are without typing, and a quick way to check another city. The first version also called its weather services with API keys, which anyone can read in a browser app.",
    objectives: [
      "Show local weather on the first visit, and still work when location access is off.",
      "Make same-named cities easy to tell apart in the search.",
      "Use services that need no API key, so there is no secret in the browser.",
    ],
    solution:
      "WeatherWise gets forecasts and city suggestions from Open-Meteo, and turns coordinates into a city name with BigDataCloud. Neither needs an API key. One module makes the requests and turns the responses into lists of hours and days, custom hooks handle loading and saved settings, and each panel on the page is its own component.",
    features: [
      "Location detection on the first visit; later visits open the last chosen city.",
      "City search with suggestions that show the region and country, usable from the keyboard.",
      "A weather panel coloured for clear, cloudy, fog, rain, snow or storm, by day or night.",
      "A 24-hour temperature chart that can be read with a mouse, a finger or the arrow keys.",
      "Wind, humidity, visibility, pressure, UV index and the sun's position between sunrise and sunset.",
      "7-day forecast with rain chance and temperature range bars.",
      "Celsius and Fahrenheit, and light and dark themes.",
      "Clear messages when location is off, a city isn't found or the forecast doesn't load.",
    ],
    techGroups: [
      { label: "Frontend", items: ["React 18", "Tailwind CSS", "JavaScript (JSX)", "SVG"] },
      { label: "Libraries", items: ["lucide-react"] },
      { label: "APIs", items: ["Browser Geolocation API", "Open-Meteo (forecast and city search)", "BigDataCloud (city names)"] },
      { label: "Tooling", items: ["Vite", "ESLint", "gh-pages"] },
    ],
    architecture: [
      "One API module builds the requests and returns the data in the shape the app uses.",
      "Custom hooks (useForecast, usePlace, useStoredState) keep loading, the chosen place and saved settings out of the components.",
      "Each panel is a component: CurrentWeather, WeekForecast, HourlyChart, Details and SunPath.",
    ],
    implementation: [
      "Search waits 300ms after typing, and AbortController cancels requests that are no longer needed.",
      "The last forecast stays on screen while the next city loads.",
      "The chart is plain SVG, so there is no chart library to download.",
      "Times are shown in the city's own time zone.",
    ],
    contributions: [
      "Designed and built the whole dashboard.",
      "Moved it from services that need API keys to ones that don't.",
      "Built the city search, the hourly chart, the themes and the error states.",
    ],
    challenges: [
      "Ignoring late responses when someone types or switches city quickly.",
      "Making the chart readable by touch and keyboard as well as by mouse.",
    ],
    achievements: [
      "No API key in the browser and nothing to configure.",
      "City search that can be used without a mouse.",
      "An interactive hourly chart written without a chart library.",
    ],
    gallery: [
      {
        src: "/projects/weatherwise/screenshots/current-weather.webp",
        alt: "WeatherWise showing 12° and overcast in London, with the 7-day forecast, hourly chart and details",
        width: 1440,
        height: 900,
      },
      {
        src: "/projects/weatherwise/screenshots/city-search-suggestions.webp",
        alt: "City search listing places that match “Hyder”, each with its region and country",
        width: 1440,
        height: 900,
      },
      {
        src: "/projects/weatherwise/screenshots/hourly-chart.webp",
        alt: "24-hour temperature chart in dark mode with one hour selected",
        width: 1440,
        height: 900,
      },
      {
        src: "/projects/weatherwise/screenshots/dark-mode.webp",
        alt: "WeatherWise dashboard in the dark theme",
        width: 1440,
        height: 900,
      },
      {
        src: "/projects/weatherwise/screenshots/full-dashboard.webp",
        alt: "Full WeatherWise page in the light theme, from the search bar to the details panel",
        width: 1440,
        height: 1198,
      },
      {
        src: "/projects/weatherwise/screenshots/mobile-current.webp",
        alt: "Mobile layout with the search bar, the night-time weather panel for Tokyo and the 7-day forecast",
        width: 1170,
        height: 2532,
      },
    ],
    video: {
      src: "/projects/weatherwise/videos/demo.mp4",
      poster: "/projects/weatherwise/videos/poster.webp",
      description:
        "Walkthrough of WeatherWise: searching for Hyderabad, reading the hourly chart, switching to Fahrenheit and the dark theme, then searching for Tokyo. The weather was live when this was recorded.",
      width: 1280,
      height: 720,
    },
  },
};
