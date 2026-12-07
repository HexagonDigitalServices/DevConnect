import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { connectDB } from './config/db.js';
import User from './models/User.js';

const people = [
  ['Ava Patel', 'Frontend developer who enjoys turning complex ideas into clear interfaces. She builds accessible web experiences for small teams.', ['React', 'TypeScript', 'CSS']],
  ['Liam Chen', 'Backend engineer focused on dependable APIs and thoughtful data models. Outside work, he experiments with home automation.', ['Node', 'MongoDB', 'Express']],
  ['Maya Johnson', 'Product-minded full stack developer who likes shipping useful tools. She is learning more about application security.', ['React', 'Node', 'Security']],
  ['Noah Garcia', 'Developer working across web and mobile projects. He cares about performance, testing, and clean documentation.', ['JavaScript', 'React', 'Testing']],
  ['Isha Sharma', 'UI engineer with a background in visual design. She helps teams make accessible interfaces that feel natural to use.', ['React', 'Accessibility', 'CSS']],
  ['Ethan Wilson', 'Cloud and platform developer building reliable services. He likes automation and sharing practical engineering tips.', ['Node', 'AWS', 'Docker']],
  ['Zara Ahmed', 'Full stack developer interested in open source and developer education. She builds simple tools that solve everyday problems.', ['JavaScript', 'MongoDB', 'React']],
  ['Oliver Brown', 'API developer who enjoys working with data and system integrations. He values clear contracts between services.', ['Express', 'Node', 'SQL']],
  ['Nina Kim', 'Creative coder exploring interactive storytelling on the web. She brings a detail-oriented approach to frontend work.', ['React', 'Animation', 'JavaScript']],
  ['Lucas Martin', 'Software engineer focused on secure and maintainable web applications. He enjoys mentoring early-career developers.', ['Security', 'Node', 'TypeScript']],
  ['Priya Nair', 'Frontend specialist who makes responsive products for a range of devices. She enjoys design systems and CSS.', ['CSS', 'React', 'Design Systems']],
  ['James Taylor', 'Developer building data-backed applications for growing businesses. He likes making complex workflows easier to understand.', ['MongoDB', 'Node', 'Python']],
  ['Sofia Rivera', 'Web developer and technical writer who likes making technology approachable. She contributes to community learning projects.', ['JavaScript', 'Documentation', 'React']],
  ['Arjun Mehta', 'Backend developer interested in distributed systems and practical security. He builds services with straightforward interfaces.', ['Node', 'Security', 'Docker']],
  ['Grace Lee', 'Mobile and web engineer creating useful products for local communities. She values readable code and inclusive design.', ['React', 'React Native', 'Accessibility']],
  ['Daniel Clark', 'Full stack developer who enjoys prototyping ideas and improving existing products. He likes pairing and learning in public.', ['Express', 'React', 'MongoDB']],
  ['Fatima Khan', 'Engineer working on developer tools and internal platforms. She is interested in making teams more productive.', ['TypeScript', 'Node', 'Testing']],
  ['Henry Davis', 'Web developer focused on performance and reliable user experiences. He enjoys profiling apps and tuning APIs.', ['JavaScript', 'Performance', 'Express']],
  ['Leila Hassan', 'Frontend developer who builds clear interfaces for complex information. She enjoys mentoring and community workshops.', ['React', 'CSS', 'Accessibility']],
  ['Mateo Lopez', 'Software developer creating web services and small open-source projects. He likes learning new tools by building with them.', ['Node', 'MongoDB', 'JavaScript']]
];

function seededGitHub(name, skills, index) {
  const username = `${name.toLowerCase().replace(/[^a-z]+/g, '-')}-dev`;
  const languages = skills.filter((skill) => ['JavaScript', 'TypeScript', 'Python', 'CSS', 'SQL'].includes(skill)).slice(0, 3);
  const safeLanguages = languages.length ? languages : ['JavaScript', 'TypeScript'];
  const topRepos = [
    { name: 'community-toolkit', description: 'A small set of practical tools for developer communities.', stars: 84 + index * 13, language: safeLanguages[0], url: `https://github.com/${username}/community-toolkit` },
    { name: 'open-notes', description: 'Notes and examples from recent experiments.', stars: 42 + index * 7, language: safeLanguages[1] || safeLanguages[0], url: `https://github.com/${username}/open-notes` },
    { name: 'starter-kit', description: 'A lightweight starter for personal projects.', stars: 18 + index * 4, language: safeLanguages[2] || safeLanguages[0], url: `https://github.com/${username}/starter-kit` }
  ];
  return {
    githubUsername: username,
    githubStats: {
      avatarUrl: '',
      profileUrl: `https://github.com/${username}`,
      publicRepos: 6 + (index % 18),
      followers: 36 + index * 47,
      following: 18 + (index * 9) % 230,
      totalStars: topRepos.reduce((sum, repo) => sum + repo.stars, 0),
      topLanguages: safeLanguages.map((language, languageIndex) => ({ name: language, count: Math.max(1, 8 - languageIndex * 2 + (index % 3)) })),
      topRepos,
      fetchedAt: new Date()
    }
  };
}

await connectDB();
const passwordHash = await bcrypt.hash('DemoPass123!', 10);
await User.deleteMany({ email: { $regex: /@example\.test$/ } });
await User.bulkWrite(people.map(([name, bio, skills], index) => ({
  insertOne: { document: { publicId: String(index + 1), name, email: `developer${index + 1}@example.test`, passwordHash, bio, skills, ...seededGitHub(name, skills, index) } }
})), { ordered: true });
console.log(`Seeded ${people.length} demo users. Shared demo password: DemoPass123!`);
await mongoose.disconnect();
