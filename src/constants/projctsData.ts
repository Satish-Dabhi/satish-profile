import aiChatAudioAssistantImage from "@/os/img/projects/axcel-ai-tutor.jpg";
import developerPortfolioImage from "@/os/img/projects/satish-os.jpg";
import enterpriseCmsImage from "@/os/img/projects/enterprise-cms-portal.jpg";
import hospitalAdminImage from "@/os/img/projects/hospital-admin-portal.jpg";
import medicalDocImage from "@/os/img/projects/medical-doc-app.jpg";
import memoryCardFlipGameImage from "@/os/img/projects/memory-game.jpg";
import modernPortFolioImage from "@/os/img/projects/modern-portfolio-website.jpg";
import realEstateImage from "@/os/img/projects/real-estate.jpg";
import recipeGuruImage from "@/os/img/projects/recipe-guru.jpg";
import smartSchoolImage from "@/os/img/projects/axcel-school-app.jpg";

export interface Project {
  id: number;
  title: string;
  description: string;
  image: string;
  technologies: string[];
  category: string;
  /** Leave out a link that doesn't work, and its button is hidden. */
  github?: string;
  demo?: string;
  /** A short case study, shown under the description. */
  story?: { title: string; text: string }[];
}

export const PROJECTS_DATA: Project[] = [
  {
    id: 10,
    title: "Medical Document Platform with Authentication",
    description:
      "A secure and compliant platform designed for healthcare professionals to manage and access medical documents with advanced encryption, expert-curated resources, and HIPAA-aligned infrastructure.",
    image: medicalDocImage,
    technologies: ["React", "Node.js", "MY SQL", "Express", "PM2"],
    category: "Full Stack",
  },
  {
    id: 2,
    title: "Smart School App",
    description:
      "A cross-platform mobile solution for school management, featuring push notifications, real-time updates, authentication, and offline capabilities, built with React Native and Firebase.",
    image: smartSchoolImage,
    technologies: ["React Native", "Firebase", "Redux", "REST API"],
    category: "Mobile",
    github: "https://github.com/Satish-Dabhi",
    demo: "https://play.google.com/store/apps/details?id=com.axcel.axcelsms&pcampaignid=web_share",
    story: [
      {
        title: "Who it's for",
        text: "Axcel International School, which wanted easier contact between the school, parents and students.",
      },
      {
        title: "What it does",
        text: "Shows the day's calendar, school news and events, and leaderboards for students and teachers.",
      },
      {
        title: "Where it is now",
        text: "On Google Play as Axcel SMS, with more than 1,000 downloads.",
      },
    ],
  },
  {
    id: 5,
    title: "Modern Portfolio Website",
    description:
      "A fully responsive and animated portfolio website built with Next.js, showcasing personal skills, projects, and interactive UI with smooth transitions.",
    image: modernPortFolioImage,
    technologies: ["Next.js", "TypeScript", "Tailwind CSS", "Framer Motion"],
    category: "Frontend",
    github: "https://github.com/Satish-Dabhi/lawyer-portfolio.git",
  },
  {
    id: 7,
    title: "AI Chat & Audio Assistant App",
    description:
      "A mobile AI chatbot app powered by OpenAI with audio interaction, real-time messaging, push notifications, and multi-platform deployment using React Native.",
    image: aiChatAudioAssistantImage,
    technologies: ["React Native", "Firebase", "OpenAI API", "Chatbot"],
    category: "Mobile",
    github: "https://github.com/Satish-Dabhi",
    demo: "https://play.google.com/store/apps/details?id=com.aihybrid&pcampaignid=web_share",
    story: [
      {
        title: "Who it's for",
        text: "Students who want help with their studies outside class.",
      },
      {
        title: "What it does",
        text: "Students sign in with email or Google, then type, speak or attach a file. An AI counsellor is there for school stress and personal worries too.",
      },
      {
        title: "Where it is now",
        text: "On Google Play as Axcel AI Tutor.",
      },
    ],
  },
  {
    id: 4,
    title: "Recipe Guru - Cooking App",
    description:
      "A real-time recipe sharing and discovery platform featuring Google authentication, search, likes, and detailed recipe info built with the MERN stack.",
    image: recipeGuruImage,
    technologies: ["React", "Google Auth", "Node.js", "MongoDB"],
    category: "Full Stack",
    github: "https://github.com/Satish-Dabhi/recipe-app.git",
    demo: "https://recipe-app-eight-dusky.vercel.app/auth",
    story: [
      {
        title: "The problem",
        text: "Food lovers want to find new recipes and keep their favourites organised, all in one place.",
      },
      {
        title: "What was built",
        text: "A React app with Google sign-in and Redux Toolkit. An Express server fetches recipes from an outside recipe service, and MongoDB keeps each person's saved list.",
      },
      {
        title: "The result",
        text: "Search for a dish, read the ingredients and steps, and save it with one tap. Saved recipes are there the next time you sign in.",
      },
    ],
  },
  {
    id: 8,
    title: "Developer Portfolio Site",
    description:
      "This site: a portfolio that works like a small operating system, with apps, a 3D wall and two 3D games, on phones and computers.",
    image: developerPortfolioImage,
    technologies: ["React", "TypeScript", "three.js", "WebGL", "GSAP", "Matter.js"],
    category: "Frontend",
    github: "https://github.com/Satish-Dabhi/satish-profile",
    demo: "https://satish-dabhi.github.io/satish-profile/",
    story: [
      {
        title: "The problem",
        text: "Most portfolios are a page you scroll once. This one had to be worth exploring and still give a busy visitor the facts quickly.",
      },
      {
        title: "What was built",
        text: "A home screen with real windows on computers and full-screen apps on phones. The projects also appear inside the games, on shop fronts and road signs.",
      },
      {
        title: "Keeping it smooth",
        text: "The 3D wall draws in the background, away from the main page, and the games lower their detail on slower devices. If 3D isn't available, simpler versions load instead.",
      },
    ],
  },
  {
    id: 3,
    title: "Enterprise CMS Portal",
    description:
      "A robust content management solution using Liferay with customized themes, user roles, and React-based portlets for enterprise-level digital experiences.",
    image: enterpriseCmsImage,
    technologies: ["Liferay", "React", "JavaScript", "CSS3", "Node.js"],
    category: "CMS",
    github: "https://github.com/Satish-Dabhi",
  },

  {
    id: 1,
    title: "Real Estate Management Platform",
    description:
      "A comprehensive full-stack property listing and management platform with secure user authentication, payment gateway integration, and real-time notifications using React, Node.js, and MongoDB.",
    image: realEstateImage,
    technologies: ["React", "Redux", "Node.js", "Express", "MongoDB"],
    category: "Full Stack",
    github: "https://github.com/Satish-Dabhi",
  },

  {
    id: 6,
    title: "Hospital Admin Portal",
    description:
      "An end-to-end hospital management system built with the MERN stack, enabling doctor-patient records, billing, prescriptions, and secure login via JWT.",
    image: hospitalAdminImage,
    technologies: [
      "React.js",
      "Node.js",
      "Express",
      "MongoDB",
      "JWT",
      "Material UI",
    ],
    category: "Full Stack",
    github: "https://github.com/Satish-Dabhi/hospital-management.git",
    story: [
      {
        title: "The problem",
        text: "A hospital needs patient details, charges and printed paperwork in one place, and the paperwork has to be readable in Gujarati.",
      },
      {
        title: "What was built",
        text: "Staff sign in, register a patient and add charges from a set list. The app then makes the bill and the letter pad as PDFs, with Gujarati text and the hospital's own header.",
      },
      {
        title: "The result",
        text: "One search finds a patient, and the bill opens from the same row, ready to print or download.",
      },
    ],
  },
  {
    id: 9,
    title: "Card Flip Memory Game",
    description:
      "A responsive and interactive memory card game that challenges users with randomized cards, smooth animations, and responsive design.",
    image: memoryCardFlipGameImage,
    technologies: ["React", "Material UI"],
    category: "Frontend",
    github: "https://github.com/Satish-Dabhi/memory-card-game.git",
    demo: "https://satish-dabhi.github.io/memory-card-game/",
  },
];
