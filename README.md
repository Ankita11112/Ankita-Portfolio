# Ankita | Portfolio

> Personal portfolio of Ankita, Full Stack Web and Mobile Developer. Built on the MERN stack.

**Live site:** https://ankita11112.github.io/Ankita-Portfolio/

## Features

- Animated hero with a typing effect
- Light and dark theme toggle
- Skills grouped in tabs
- Experience timeline
- Project gallery with category filters
- Contact form that saves messages to MongoDB through the Express API (falls back to email when no API is configured)
- Responsive layout with scroll reveal animations and reduced-motion support
- Downloadable resume

## Tech stack

| Layer | Tools |
| --- | --- |
| Client | React 18, Vite, plain CSS |
| Server | Node.js, Express, Mongoose |
| Database | MongoDB |
| Hosting | GitHub Pages (client, deployed by GitHub Actions) |

## Run locally

```bash
git clone https://github.com/Ankita11112/Ankita-Portfolio.git
cd Ankita-Portfolio
```

**Client**

```bash
cd client
npm install
npm run dev
```

**Server**

```bash
cd server
npm install
cp .env.example .env   # add your MongoDB connection string
npm run dev
```

To connect the contact form to the API, set `VITE_API_URL` (for example `http://localhost:5000`) in `client/.env`, or as a repository variable for the GitHub Pages build.

## Project structure

```text
client/   React app (src/App.jsx, src/data.js, src/styles.css)
server/   Express API with the Message model
.github/  GitHub Pages deploy workflow
```

To update the content, edit `client/src/data.js`.

## Contact

[LinkedIn](https://www.linkedin.com/in/ankita-5a405a218/) · [GitHub](https://github.com/Ankita11112) · ankita35190@gmail.com
