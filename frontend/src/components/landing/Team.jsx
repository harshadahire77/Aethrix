
import { useState } from 'react';
import {
  ArrowUpRight,
  Check,
  Globe2,
  Sprout
} from 'lucide-react';

import './Team.css';


// ==========================================
// AETHRIX — TEAM MEMBERS
// ==========================================

const TEAM = [
  {
    id: 'harshad',

    name: 'Harshad Ahire',

    initials: 'HA',

    role: 'Project Lead & Full-Stack Developer',

    photo: null,

    color: '#234b35',

    lead: true,

    responsibilities: [
      'Project architecture & technical leadership',
      'FastAPI backend development',
      'End-to-end system integration',
      'GitHub collaboration & deployment'
    ],

    skills: [
      'React',
      'FastAPI',
      'Python',
      'GitHub'
    ],

    socials: {
      github: 'https://github.com/harshadahire77',

      linkedin: 'https://www.linkedin.com/in/harshad-ahire/',

      portfolio: 'http://harshadahire.vercel.app/',

      twitter: 'https://x.com/Harshadahire05'
    }
  },

  {
    id: 'siddhi',

    name: 'Siddhi Shirke',

    initials: 'SS',

    role: 'Frontend & UI/UX Lead',

    photo: null,

    color: '#62825b',

    responsibilities: [
      'React frontend development',
      'Farmer dashboard & voice interface',
      'Responsive UI/UX design',
      'Accessibility & frontend testing'
    ],

    skills: [
      'React',
      'JavaScript',
      'CSS',
      'UI/UX'
    ],

    socials: {
      github: 'https://github.com/SidShirke30',

      linkedin: 'https://www.linkedin.com/in/siddhi-shirke-90664a35a/',

      portfolio: 'https://portfolio-website-gray-two-39.vercel.app/'
    }
  },

  {
    id: 'mahi',

    name: 'Mahi Roy',

    initials: 'MR',

    role: 'Voice AI & Speech Engineering Lead',

    photo: null,

    color: '#547a69',

    responsibilities: [
      'Gnani Prisma streaming STT',
      'Gnani Timbre voice synthesis',
      'Real-time audio & WebSocket integration',
      'Multilingual and outdoor noise testing'
    ],

    skills: [
      'Gnani Prisma',
      'Gnani Timbre',
      'WebSockets',
      'Python'
    ],

    socials: {
      github: 'https://github.com/Roymahi',

      linkedin: 'https://www.linkedin.com/in/mahi-d-roy',

      twitter: 'https://x.com/Mah1Roy/media'
    }
  },

  {
    id: 'archana',

    name: 'Archana Gaikwad',

    initials: 'AG',

    role: 'AI & Agricultural Intelligence Lead',

    photo: null,

    color: '#806b43',

    responsibilities: [
      'Gnani Evon LLM integration',
      'Structured crop-health report extraction',
      'Voice corrections & field validation',
      'Guideline-based outbreak escalation'
    ],

    skills: [
      'Gnani Evon',
      'NLP',
      'Python',
      'AI'
    ],

    socials: {
      github: 'https://github.com/Archana710',

      linkedin: 'https://www.linkedin.com/in/archana-gaikwad-20539833b/'
    }
  },

  {
    id: 'pranjal',

    name: 'Pranjal Daghale',

    initials: 'PD',

    role: 'Database, Authentication & QA Lead',

    photo: null,

    color: '#4e6950',

    responsibilities: [
      'Supabase & PostgreSQL management',
      'Clerk authentication & authorization',
      'Crop report storage & history',
      'Automated testing & quality assurance'
    ],

    skills: [
      'Supabase',
      'PostgreSQL',
      'Clerk',
      'Pytest'
    ],

    socials: {
      github: 'https://github.com/pranjaldaghale22',

      linkedin: 'https://www.linkedin.com/in/pranjal-daghale-76a210300/'
    }
  }
];


// ==========================================
// SOCIAL ICONS
// ==========================================

const SOCIAL_NAMES = {
  github: 'GitHub',
  linkedin: 'LinkedIn',
  portfolio: 'Portfolio',
  twitter: 'X'
};


function SocialIcon({ type }) {

  if (type === 'github') {
    return (
      <svg
        viewBox="0 0 24 24"
        width="20"
        height="20"
        fill="currentColor"
        aria-hidden="true"
      >
        <path d="M12 .75a11.25 11.25 0 0 0-3.56 21.92c.56.1.77-.24.77-.54v-2.1c-3.13.68-3.79-1.33-3.79-1.33-.51-1.3-1.25-1.65-1.25-1.65-1.03-.7.08-.69.08-.69 1.14.08 1.74 1.17 1.74 1.17 1.01 1.73 2.65 1.23 3.3.94.1-.73.39-1.23.71-1.51-2.5-.28-5.13-1.25-5.13-5.56 0-1.23.44-2.23 1.16-3.02-.12-.28-.5-1.43.11-2.98 0 0 .95-.3 3.09 1.15a10.8 10.8 0 0 1 5.63 0c2.14-1.45 3.08-1.15 3.08-1.15.62 1.55.23 2.7.12 2.98.72.79 1.16 1.79 1.16 3.02 0 4.32-2.63 5.28-5.14 5.55.4.35.76 1.03.76 2.08v3.1c0 .3.2.65.77.54A11.25 11.25 0 0 0 12 .75Z"/>
      </svg>
    );
  }

  if (type === 'linkedin') {
    return (
      <svg
        viewBox="0 0 24 24"
        width="20"
        height="20"
        fill="currentColor"
        aria-hidden="true"
      >
        <path d="M20.45 2H3.55A1.55 1.55 0 0 0 2 3.55v16.9A1.55 1.55 0 0 0 3.55 22h16.9A1.55 1.55 0 0 0 22 20.45V3.55A1.55 1.55 0 0 0 20.45 2ZM8 19H5V9h3ZM6.5 7.65a1.74 1.74 0 1 1 0-3.48 1.74 1.74 0 0 1 0 3.48ZM19 19h-3v-4.87c0-1.16-.02-2.65-1.62-2.65-1.62 0-1.88 1.27-1.88 2.57V19h-3V9h2.88v1.36h.04a3.16 3.16 0 0 1 2.84-1.56c3.04 0 3.74 2 3.74 4.6Z"/>
      </svg>
    );
  }

  if (type === 'twitter') {
    return (
      <svg
        viewBox="0 0 24 24"
        width="19"
        height="19"
        fill="currentColor"
        aria-hidden="true"
      >
        <path d="M18.9 2H22l-6.77 7.74L23.2 22h-6.24l-4.89-7.4L5.6 22H2.47l7.27-8.31L1.8 2h6.4l4.42 6.75ZM17.8 20h1.73L7.25 3.9H5.4Z"/>
      </svg>
    );
  }

  return <Globe2 size={20} aria-hidden="true" />;
}


// ==========================================
// MEMBER PROFILE PHOTO
// ==========================================

function MemberAvatar({ member }) {

  const [imageFailed, setImageFailed] =
    useState(false);

  const hasPhoto =
    member.photo && !imageFailed;

  return (
    <div
      className="ax-member-avatar"
      style={{
        '--member-color': member.color
      }}
    >

      {hasPhoto ? (

        <img
          src={`${import.meta.env.BASE_URL}images/team/${member.photo}`}
          alt={member.name}
          width="120"
          height="120"
          loading="lazy"
          decoding="async"
          onError={() => setImageFailed(true)}
        />

      ) : (

        <span aria-hidden="true">
          {member.initials}
        </span>

      )}

    </div>
  );
}


// ==========================================
// INDIVIDUAL TEAM MEMBER CARD
// ==========================================

function MemberCard({ member }) {

  return (
    <article className="ax-member-card">

      <div className="ax-member-decoration" />

      {/* Profile */}

      <div className="ax-member-profile">

        <MemberAvatar member={member} />

        {member.lead && (
          <span className="ax-member-lead">
            <Sprout size={13} />
            Team Lead
          </span>
        )}

        <h3>{member.name}</h3>

        <p className="ax-member-role">
          {member.role}
        </p>

      </div>


      {/* Responsibilities */}

      <div className="ax-member-work">

        <h4>PROJECT RESPONSIBILITIES</h4>

        <ul>

          {member.responsibilities.map(task => (
            <li key={task}>

              <Check
                size={16}
                aria-hidden="true"
              />

              <span>{task}</span>

            </li>
          ))}

        </ul>

      </div>


      {/* Assigned technology stack */}

      <div className="ax-member-skills">

        {member.skills.map(skill => (
          <span key={skill}>
            {skill}
          </span>
        ))}

      </div>


      {/* Social profiles */}

      <div className="ax-member-socials">

        {Object.entries(member.socials).map(
          ([type, url]) => (

            <a
              key={type}
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              title={SOCIAL_NAMES[type]}
              aria-label={`${member.name} on ${SOCIAL_NAMES[type]} (opens in a new tab)`}
            >

              <SocialIcon type={type} />

            </a>

          )
        )}

      </div>

    </article>
  );
}


// ==========================================
// MAIN TEAM SECTION
// ==========================================

export default function Team() {

  return (
    <section
      id="team"
      className="ax-section ax-container ax-team-section"
      aria-labelledby="ax-team-title"
    >

      {/* Section heading */}

      <div className="ax-team-heading">

        <span className="ax-kicker">

          <Sprout size={16} />

          THE PEOPLE BEHIND AETHRIX

        </span>

        <h2 id="ax-team-title">

          Meet the <em>team.</em>

        </h2>

        <p>
          Five minds. One mission. Building
          intelligent technology that gives every
          farmer a voice.
        </p>

        <div className="ax-team-heading-line" />

      </div>


      {/* Team member cards */}

      <div className="ax-team-grid">

        {TEAM.map(member => (
          <MemberCard
            key={member.id}
            member={member}
          />
        ))}

      </div>


      {/* Section footer */}

      <div className="ax-team-bottom">

        <div className="ax-team-bottom-icon">

          <Sprout size={25} />

        </div>

        <div>

          <strong>
            Built together for a better
            agricultural future.
          </strong>

          <p>
            Aethrix · Hack Odisha 6.0 · Agriculture
          </p>

        </div>

        <a
          href="#top"
          className="ax-team-top-link"
        >
          Back to top

          <ArrowUpRight size={17} />

        </a>

      </div>

    </section>
  );
}
