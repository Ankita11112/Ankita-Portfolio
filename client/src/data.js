import photo from "./ankita.webp";
import cutout from "./ankita-cutout.webp";

const GH = "https://github.com/Ankita11112";

export const profile = {
  name: "Ankita",
  roles: ["Full Stack Developer", "MERN Stack Developer", "React Native Developer", "Wix Velo Developer"],
  intro:
    "I build scalable web applications, cross-platform mobile apps, e-commerce stores and custom Wix platforms, from REST API design to the final responsive UI.",
  location: "Ludhiana, Punjab, India",
  email: "ankita35190@gmail.com",
  github: GH,
  linkedin: "https://www.linkedin.com/in/ankita-5a405a218/",
  title: "Full Stack Web & Mobile Developer",
  avatar: photo, // passport-size portrait (7:9)
  cutout, // portrait with the background removed, for the hero
  resume: GH + "/Ankita-Portfolio/raw/main/Ankita_Resume.pdf",
};

export const stats = [
  { value: 3, suffix: "+", label: "Years of experience" },
  { value: 3, suffix: "", label: "Companies" },
  { value: 50, suffix: "+", label: "GitHub repositories" },
];

export const skills = {
  Frontend: ["React.js", "Next.js", "Redux Toolkit", "JavaScript (ES6+)", "TypeScript", "Tailwind CSS", "Material UI", "Bootstrap"],
  Mobile: ["React Native", "Expo", "Android Studio"],
  Backend: ["Node.js", "Express.js", "REST APIs", "JWT Authentication", "Payment Gateways", "API Integration"],
  Database: ["MongoDB", "Mongoose", "Firebase Firestore", "SQL"],
  Wix: ["Wix Studio", "Wix Velo", "Wix Headless", "Wix Stores", "Wix CMS", "Dynamic Pages"],
  Tools: ["Git", "GitHub", "VS Code", "Cloudinary", "Vite", "Linux"],
};

export const experience = [
  {
    company: "Mayu Technologies Pvt. Ltd.",
    role: "Full Stack Web & Mobile Developer",
    period: "Apr 2025 - Present",
    points: [
      "Build and maintain production web and mobile apps with React Native, Expo, Wix Velo, Firebase, Node.js and MongoDB.",
      "Developed a custom flight search page on Wix Velo for Abeona International.",
      "Built online and offline course pages for UPES and Pearl Academy on Wix with complex CMS collections.",
      "Delivered the Sanatan Dharma Temple mobile platform with payments, live streaming and event scheduling.",
    ],
  },
  {
    company: "V Recruiter",
    role: "Full Stack Web Developer",
    period: "Aug 2024 - Feb 2025",
    points: [
      "Designed and developed the JobHub job portal and Resume Creator platforms on the MERN stack.",
      "Built responsive candidate, employer and admin dashboards for recruitment workflows.",
      "Developed REST APIs and optimized MongoDB queries for performance and scalability.",
    ],
  },
  {
    company: "Omninos Technologies",
    role: "ReactJS Developer",
    period: "Jun 2023 - Jun 2024",
    points: [
      "Developed React.js applications and reusable UI components for e-learning, e-commerce and corporate platforms.",
      "Improved responsiveness, mobile compatibility and page load performance.",
    ],
  },
];

export const projects = [
  { title: "JobHub", type: "Full Stack", text: "Job portal with candidate, employer and admin dashboards, job posting, resume uploads and OTP verification.", tech: ["React", "Tailwind CSS", "Express", "MongoDB"], link: GH + "/JobHub_Project" },
  { title: "Study Notion", type: "Full Stack", text: "E-learning platform with course purchase, instructor tools, content sharing and user management.", tech: ["React", "Redux Toolkit", "Node.js", "MongoDB"], link: GH + "/Study-Notion" },
  { title: "Sanatan Dharma Temple App", type: "Mobile", text: "Temple community mobile app with a store, donations, puja catalog, events calendar and members area.", tech: ["React Native", "Expo", "Wix Headless"], link: GH + "/Sanatan-Dharma-App" },
  { title: "ProShop", type: "Full Stack", text: "E-commerce store with cart, multi-step checkout, dark mode and an admin panel, backed by a REST API.", tech: ["React", "Redux Toolkit", "Express", "MongoDB"], link: GH + "/Proshop" },
  { title: "Medical Store", type: "Full Stack", text: "Medicine catalogue with JWT login, admin-only product management and image uploads.", tech: ["Node.js", "Express", "MongoDB", "JWT"], link: GH + "/Medical-Project" },
  { title: "Resume Builder", type: "Frontend", text: "Pick a template, fill a guided form and download a professional resume as a PDF.", tech: ["React", "Redux Toolkit", "jsPDF"], link: GH + "/Jobhub-Resume-Builder" },
  { title: "Abeona Flight Search", type: "Full Stack", text: "Custom private-jet flight search page with dynamic results, built on Wix Velo for Abeona International.", tech: ["Wix Velo", "Wix CMS"] },
  { title: "APMA Pro", type: "Full Stack", text: "Professional and educational services platform with structured CMS collections and dynamic course pages.", tech: ["Wix Velo", "Wix CMS"] },
  { title: "Evelyn Awaits", type: "Full Stack", text: "Image generation feature that lets customers create and frame personalized images.", tech: ["Wix Velo", "Cloudinary API"] },
  { title: "Ritually", type: "Client Work", text: "Spiritual services platform with online pooja booking, secure payments and a management dashboard.", tech: ["Online Booking", "Payments"] },
  { title: "Edunira", type: "Full Stack", text: "Edunira platform on Wix Velo, including its Institution Dashboard and Admin Dashboard.", tech: ["Wix Velo", "Wix CMS"] },
  { title: "Spider Mower", type: "Full Stack", text: "Rebuilt spidermower.com on Wix with an SEO migration from the old site, plus a product configurator on Wix CMS.", tech: ["Wix", "Wix CMS", "SEO"] },
  { title: "Countries Explorer", type: "Frontend", text: "Browse every country with search, region filter, pagination, detail pages and dark mode.", tech: ["React", "REST Countries API"], link: GH + "/Various-Countries-flags-Project-React" },
  { title: "Travello", type: "Frontend", text: "Travel landing page with a video hero, destination cards and scroll animations.", tech: ["React", "Vite", "Sass"], link: GH + "/Travello-React-Project" },
];

// Total months of work experience at the end of each year, from the job dates above
export const growth = [
  { year: "2023", months: 7 },
  { year: "2024", months: 18 },
  { year: "2025", months: 29 },
  { year: "2026", months: 41 },
];

export const education = {
  degree: "B.Tech in Information Technology",
  school: "Guru Nanak Dev Engineering College, Ludhiana",
  period: "2019 - 2023",
  score: "CGPA 8.18",
};
