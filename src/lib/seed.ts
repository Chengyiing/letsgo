import { randomUUID } from "node:crypto";
import type { DatabaseSync } from "node:sqlite";
import { hashPassword } from "./password";
import { nextAt } from "./time";

type SeedUser = {
  email: string;
  name: string;
  year: string;
  major: string;
  bio: string;
  interests: string[];
  photos?: string[];
  age?: number;
  gender?: string;
  relationshipStatus?: string;
  showRelationship?: boolean;
  openToDating?: boolean;
};

const now = Date.now();
const HOUR = 3_600_000;

const SEED_USERS: Record<string, SeedUser> = {
  demo: {
    email: "demo@andrew.cmu.edu",
    name: "Mia Lin",
    year: "Junior",
    major: "Information Systems",
    bio: "Always down for matcha runs and museum afternoons. New to Pittsburgh — show me your favorite spots.",
    interests: ["Coffee", "Museums", "Tennis", "Photography", "Board games"],
    photos: ["/demo/mia.jpg", "/demo/still-coffee.jpg", "/demo/mia-2.jpg"],
    age: 21,
    gender: "woman",
    relationshipStatus: "single",
    showRelationship: false,
    openToDating: true,
  },
  maya: {
    email: "maya@andrew.cmu.edu",
    name: "Maya Patel",
    year: "Sophomore",
    major: "Computer Science",
    bio: "TA in training. Will trade snacks for debugging help.",
    interests: ["Boba", "Coffee", "Gaming", "Running"],
    photos: ["/demo/maya.jpg", "/demo/still-hike.jpg"],
    age: 20,
    gender: "woman",
    relationshipStatus: "single",
    openToDating: false,
  },
  ethan: {
    email: "ethan@andrew.cmu.edu",
    name: "Ethan Kim",
    year: "Senior",
    major: "Electrical & Computer Engineering",
    bio: "Gym rat by day, ramen hunter by night.",
    interests: ["Gym", "Running", "Gaming", "Cooking"],
    photos: ["/demo/ethan.jpg", "/demo/still-gym.jpg"],
    age: 22,
    gender: "man",
    openToDating: true,
  },
  sofia: {
    email: "sofia@andrew.cmu.edu",
    name: "Sofia Rodriguez",
    year: "Master's",
    major: "Computational Finance",
    bio: "Here for live music and good espresso.",
    interests: ["Concerts", "Music", "Photography", "Travel"],
    photos: ["/demo/sofia.jpg", "/demo/still-record.jpg"],
    openToDating: false,
  },
  daniel: {
    email: "daniel@andrew.cmu.edu",
    name: "Daniel Wu",
    year: "Junior",
    major: "Business Analytics",
    bio: "Startup nerd. Always planning the next brunch.",
    interests: ["Startups", "Coffee", "Basketball", "Travel"],
    photos: ["/demo/daniel.jpg", "/demo/still-ramen.jpg"],
    openToDating: true,
  },
  priya: {
    email: "priya@andrew.cmu.edu",
    name: "Priya Sharma",
    year: "PhD",
    major: "Robotics",
    bio: "Ask me about robot arms and board game strategy.",
    interests: ["Board games", "Badminton", "Reading", "Coffee"],
    photos: ["/demo/priya.jpg", "/demo/still-coffee.jpg"],
    age: 26,
    gender: "woman",
    openToDating: false,
  },
  liam: {
    email: "liam@andrew.cmu.edu",
    name: "Liam O'Brien",
    year: "First-year",
    major: "Undeclared",
    bio: "Pittsburgh local. I know where the good pizza is.",
    interests: ["Film", "Basketball", "Cooking", "Hiking"],
    photos: ["/demo/liam.jpg", "/demo/still-skyline.jpg"],
    openToDating: false,
  },
  jenny: {
    email: "jenny@andrew.cmu.edu",
    name: "Jenny Zhang",
    year: "Junior",
    major: "Design",
    bio: "Collecting vintage tees and gallery flyers.",
    interests: ["Design", "Museums", "Photography", "Coffee"],
    photos: ["/demo/jenny.jpg", "/demo/still-coffee.jpg"],
    age: 21,
    gender: "woman",
    openToDating: false,
  },
  marcus: {
    email: "marcus@andrew.cmu.edu",
    name: "Marcus Johnson",
    year: "Sophomore",
    major: "Architecture",
    bio: "Sketching buildings, riding bikes, chasing jazz.",
    interests: ["Music", "Photography", "Hiking", "Coffee"],
    photos: ["/demo/marcus.jpg", "/demo/still-skyline.jpg"],
    openToDating: false,
  },
  anya: {
    email: "anya@andrew.cmu.edu",
    name: "Anya Petrova",
    year: "Senior",
    major: "Mathematical Sciences",
    bio: "Proofs, piano, and long walks in Schenley.",
    interests: ["Reading", "Music", "Hiking", "Board games"],
    photos: ["/demo/anya.jpg", "/demo/still-hike.jpg"],
    openToDating: false,
  },
  noah: {
    email: "noah@andrew.cmu.edu",
    name: "Noah Williams",
    year: "Master's",
    major: "Human-Computer Interaction",
    bio: "Camera in one hand, climbing chalk in the other.",
    interests: ["Photography", "Hiking", "Travel", "Coffee"],
    photos: ["/demo/noah.jpg", "/demo/still-hike.jpg"],
    openToDating: false,
  },
};

type SeedActivity = {
  key: string;
  host: string;
  title: string;
  category: string;
  description: string;
  location: string;
  startsAt: number;
  endsAt?: number | null;
  timeMode?: "exact" | "flexible" | "range" | "tbd";
  flexMinutes?: number;
  audience?: "everyone" | "undergrad" | "grad";
  photos?: string[];
  capacity: number;
  autoAccept: boolean;
  createdAt: number;
};

const ACTIVITIES: SeedActivity[] = [
  {
    key: "study",
    host: "maya",
    title: "15-213 cram session at Hunt",
    category: "study",
    description:
      "Bring snacks. I booked a 4th floor study room and I have endless practice exams.",
    location: "Hunt Library · 4th floor",
    startsAt: now + 3 * HOUR,
    timeMode: "flexible",
    flexMinutes: 30,
    audience: "undergrad",
    photos: ["/demo/still-coffee.jpg"],
    capacity: 3,
    autoAccept: true,
    createdAt: now - 5 * HOUR,
  },
  {
    key: "gym",
    host: "ethan",
    title: "Evening lift at Wiegand",
    category: "gym",
    description:
      "Leg day. Need a spotter — all levels welcome, we'll figure out a plan together.",
    location: "Wiegand Gym · CUC",
    startsAt: now + 5 * HOUR,
    timeMode: "flexible",
    flexMinutes: 60,
    photos: ["/demo/still-gym.jpg"],
    capacity: 2,
    autoAccept: true,
    createdAt: now - 4 * HOUR,
  },
  {
    key: "lunch",
    host: "daniel",
    title: "Lunch at Tartan Express",
    category: "food",
    description:
      "Craving a build-your-own bowl. Quick 45-minute break between classes.",
    location: "Tartan Express · CUC",
    startsAt: nextAt(12, 30),
    photos: ["/demo/lunch.jpg"],
    capacity: 2,
    autoAccept: true,
    createdAt: now - 2 * HOUR,
  },
  {
    key: "badminton",
    host: "priya",
    title: "Badminton doubles tonight",
    category: "sports",
    description:
      "We're one player short for doubles at the CUC courts. Rackets available.",
    location: "CUC Courts",
    startsAt: now + 6 * HOUR,
    capacity: 3,
    autoAccept: true,
    createdAt: now - 3 * HOUR,
  },
  {
    key: "philharmonic",
    host: "sofia",
    title: "CMU Philharmonic at Kresge",
    category: "events",
    description:
      "Student rush tickets tonight. Let's grab coffee after the show and dissect it.",
    location: "Kresge Auditorium",
    startsAt: nextAt(19, 30, 2),
    photos: ["/demo/still-record.jpg"],
    capacity: 1,
    autoAccept: false,
    createdAt: now - 8 * HOUR,
  },
  {
    key: "thrift",
    host: "jenny",
    title: "Thrifting run to Squirrel Hill",
    category: "fun",
    description:
      "Hunting vintage tees on Murray Ave. I'll bring iced coffee for the crew.",
    location: "Murray Ave · Squirrel Hill",
    startsAt: nextAt(14, 0, 1),
    capacity: 2,
    autoAccept: false,
    createdAt: now - 6 * HOUR,
  },
  {
    key: "jazz",
    host: "marcus",
    title: "Live jazz at the Ace Hotel",
    category: "events",
    description:
      "The trio starts at 8. Rideshare from campus around 7:15 — we can split the fare.",
    location: "The Ace Hotel · East Liberty",
    startsAt: nextAt(20, 0, 1),
    photos: ["/demo/still-record.jpg"],
    capacity: 3,
    autoAccept: true,
    createdAt: now - 7 * HOUR,
  },
  {
    key: "homework",
    host: "anya",
    title: "Proofreading 21-355 homework",
    category: "study",
    description:
      "Stuck on problem 4 (real analysis). Want a second pair of eyes — I'll bring tea.",
    location: "Gates Hillman · 8th floor",
    startsAt: now + 4 * HOUR,
    audience: "undergrad",
    photos: ["/demo/still-coffee.jpg"],
    capacity: 1,
    autoAccept: true,
    createdAt: now - 1 * HOUR,
  },
  {
    key: "soccer",
    host: "liam",
    title: "Pickup soccer at Gesling",
    category: "sports",
    description:
      "Casual 5v5, cleats optional. I have an extra ball and pinnies.",
    location: "Gesling Stadium",
    startsAt: nextAt(17, 0, 1),
    capacity: 5,
    autoAccept: true,
    createdAt: now - 12 * HOUR,
  },
  {
    key: "sunset",
    host: "noah",
    title: "Golden hour photos at the Point",
    category: "fun",
    description:
      "Sunset by the fountain. Bring a camera or just come vibe — I'll take portraits.",
    location: "Point State Park",
    startsAt: nextAt(17, 45, 1),
    photos: ["/demo/still-skyline.jpg"],
    capacity: 3,
    autoAccept: true,
    createdAt: now - 9 * HOUR,
  },
  {
    key: "phipps",
    host: "demo",
    title: "Sunday at Phipps Conservatory",
    category: "fun",
    description:
      "The winter flower show just opened. Student tickets are $10 — let's make a morning of it.",
    location: "Phipps Conservatory",
    startsAt: nextAt(13, 0, 3),
    photos: ["/demo/phipps.jpg"],
    capacity: 3,
    autoAccept: false,
    createdAt: now - 20 * HOUR,
  },
  {
    key: "ramen",
    host: "sofia",
    title: "Ramen crawl on Forbes",
    category: "food",
    description:
      "Two spots, one mission: find the best tonkotsu near campus.",
    location: "Forbes Ave",
    startsAt: nextAt(18, 30, 2),
    photos: ["/demo/still-ramen.jpg"],
    capacity: 4,
    autoAccept: true,
    createdAt: now - 10 * HOUR,
  },
  {
    key: "warhol",
    host: "jenny",
    title: "Gallery night at The Warhol",
    category: "events",
    description:
      "Free Friday evening at the museum, then snacks in Oakland.",
    location: "The Andy Warhol Museum",
    startsAt: nextAt(18, 0, 4),
    capacity: 2,
    autoAccept: false,
    createdAt: now - 14 * HOUR,
  },
  {
    key: "ski",
    host: "noah",
    title: "Weekend ski trip to Seven Springs",
    category: "travel",
    description:
      "Cabin for four, carpool from Morewood. Beginners welcome — we can split lessons and groceries.",
    location: "Seven Springs · meet at Morewood",
    startsAt: nextAt(8, 0, 6),
    endsAt: nextAt(18, 0, 8),
    timeMode: "range",
    photos: ["/demo/ski.jpg"],
    audience: "everyone",
    capacity: 4,
    autoAccept: false,
    createdAt: now - 16 * HOUR,
  },
  {
    key: "gradstudy",
    host: "priya",
    title: "Grad-only ML paper reading",
    category: "study",
    description:
      "Week's paper: diffusion policy. Coffee and whiteboard markers provided.",
    location: "Gates Hillman · 6th floor",
    startsAt: nextAt(16, 0, 2),
    audience: "grad",
    capacity: 3,
    autoAccept: true,
    createdAt: now - 11 * HOUR,
  },
  {
    key: "sunrise",
    host: "liam",
    title: "Sunrise hike at Schenley",
    category: "sports",
    description:
      "Leave when it looks clear — we'll pick the morning together in the group chat.",
    location: "Schenley Park · Flagstaff",
    startsAt: now + 10 * 24 * HOUR,
    photos: ["/demo/still-hike.jpg"],
    timeMode: "tbd",
    audience: "everyone",
    capacity: 3,
    autoAccept: true,
    createdAt: now - 30 * 60_000,
  },
];

export function seedIfEmpty(db: DatabaseSync) {
  db.exec("BEGIN IMMEDIATE");
  try {
    const row = db.prepare("SELECT COUNT(*) AS n FROM users").get() as {
      n: number;
    };
    if (row.n > 0) {
      db.exec("COMMIT");
      return;
    }

    const passwordHash = hashPassword("letsgo123");
    const insertUser = db.prepare(
      `INSERT INTO users (id, email, password_hash, name, year, major, bio, interests,
        photos, age, gender, relationship_status, show_relationship, open_to_dating, onboarded, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`
    );
    const userIds: Record<string, string> = {};
    let i = 0;
    for (const [key, u] of Object.entries(SEED_USERS)) {
      const id = randomUUID();
      userIds[key] = id;
      insertUser.run(
        id,
        u.email,
        passwordHash,
        u.name,
        u.year,
        u.major,
        u.bio,
        JSON.stringify(u.interests),
        JSON.stringify(u.photos ?? []),
        u.age ?? null,
        u.gender ?? null,
        u.relationshipStatus ?? null,
        u.showRelationship ? 1 : 0,
        u.openToDating ? 1 : 0,
        now - 30 * 24 * HOUR + i * 1000
      );
      i++;
    }

    const insertActivity = db.prepare(
      `INSERT INTO activities (id, host_id, title, category, description, location, starts_at,
        ends_at, time_mode, flex_minutes, audience, photos, capacity, auto_accept, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'open', ?)`
    );
    const activityIds: Record<string, string> = {};
    for (const a of ACTIVITIES) {
      const id = randomUUID();
      activityIds[a.key] = id;
      insertActivity.run(
        id,
        userIds[a.host],
        a.title,
        a.category,
        a.description,
        a.location,
        a.startsAt,
        a.endsAt ?? null,
        a.timeMode ?? "exact",
        a.flexMinutes ?? 0,
        a.audience ?? "everyone",
        JSON.stringify(a.photos ?? []),
        a.capacity,
        a.autoAccept ? 1 : 0,
        a.createdAt
      );
    }

    const insertSwipe = db.prepare(
      `INSERT INTO swipes (id, user_id, activity_id, direction, created_at) VALUES (?, ?, ?, 'right', ?)`
    );
    const insertRequest = db.prepare(
      `INSERT INTO requests (id, activity_id, user_id, status, created_at) VALUES (?, ?, ?, ?, ?)`
    );
    const insertChat = db.prepare(
      `INSERT INTO chats (id, activity_id, kind, created_at) VALUES (?, ?, ?, ?)`
    );
    const insertMember = db.prepare(
      `INSERT INTO chat_members (chat_id, user_id, created_at) VALUES (?, ?, ?)`
    );
    const insertMessage = db.prepare(
      `INSERT INTO messages (id, chat_id, sender_id, text, created_at) VALUES (?, ?, ?, ?, ?)`
    );

    // Multi-person plans open their group chat as soon as they're posted.
    const groupChats: Record<string, string> = {};
    for (const a of ACTIVITIES) {
      if (a.capacity > 1) {
        const chatId = randomUUID();
        groupChats[a.key] = chatId;
        insertChat.run(chatId, activityIds[a.key], "group", a.createdAt);
        insertMember.run(chatId, userIds[a.host], a.createdAt);
      }
    }

    const demoId = userIds.demo;

    // Demo joined Maya's study session (group plan)
    insertSwipe.run(randomUUID(), demoId, activityIds.study, now - 2 * HOUR);
    insertRequest.run(
      randomUUID(),
      activityIds.study,
      demoId,
      "accepted",
      now - 2 * HOUR
    );
    insertMember.run(groupChats.study, demoId, now - 2 * HOUR);
    insertMessage.run(
      randomUUID(),
      groupChats.study,
      demoId,
      "I'm in! Do I need to bring anything?",
      now - 110 * 60_000
    );
    insertMessage.run(
      randomUUID(),
      groupChats.study,
      userIds.maya,
      "Just your laptop and caffeine ☕",
      now - 105 * 60_000
    );
    insertMessage.run(
      randomUUID(),
      groupChats.study,
      demoId,
      "Perfect. See you at 7?",
      now - 100 * 60_000
    );
    insertMessage.run(
      randomUUID(),
      groupChats.study,
      userIds.maya,
      "Deal. I'll save you a seat by the window.",
      now - 95 * 60_000
    );

    // Demo joined Priya's badminton game (group plan)
    insertSwipe.run(
      randomUUID(),
      demoId,
      activityIds.badminton,
      now - 40 * 60_000
    );
    insertRequest.run(
      randomUUID(),
      activityIds.badminton,
      demoId,
      "accepted",
      now - 40 * 60_000
    );
    insertMember.run(groupChats.badminton, demoId, now - 40 * 60_000);
    insertMessage.run(
      randomUUID(),
      groupChats.badminton,
      userIds.priya,
      "We're on court 3 — come a few minutes early to warm up!",
      now - 38 * 60_000
    );
    insertMessage.run(
      randomUUID(),
      groupChats.badminton,
      demoId,
      "On my way after class, save me a racket 🙏",
      now - 32 * 60_000
    );

    // Marcus joined too, so the group reads like a mixed crowd
    insertSwipe.run(
      randomUUID(),
      userIds.marcus,
      activityIds.badminton,
      now - 36 * 60_000
    );
    insertRequest.run(
      randomUUID(),
      activityIds.badminton,
      userIds.marcus,
      "accepted",
      now - 36 * 60_000
    );
    insertMember.run(groupChats.badminton, userIds.marcus, now - 36 * 60_000);
    insertMessage.run(
      randomUUID(),
      groupChats.badminton,
      userIds.marcus,
      "Bringing extra shuttles from my dorm — see you on court.",
      now - 30 * 60_000
    );

    // Demo joined Anya's 1-seat plan (direct chat)
    const homeworkChatId = randomUUID();
    insertSwipe.run(
      randomUUID(),
      demoId,
      activityIds.homework,
      now - 90 * 60_000
    );
    insertRequest.run(
      randomUUID(),
      activityIds.homework,
      demoId,
      "accepted",
      now - 90 * 60_000
    );
    insertChat.run(
      homeworkChatId,
      activityIds.homework,
      "direct",
      now - 90 * 60_000
    );
    insertMember.run(homeworkChatId, userIds.anya, now - 90 * 60_000);
    insertMember.run(homeworkChatId, demoId, now - 90 * 60_000);
    insertMessage.run(
      randomUUID(),
      homeworkChatId,
      userIds.anya,
      "I'll be at the 8th floor table with the green notebook.",
      now - 70 * 60_000
    );
    insertMessage.run(
      randomUUID(),
      homeworkChatId,
      demoId,
      "Perfect, see you at 4.",
      now - 65 * 60_000
    );

    // Demo's Phipps plan: Jenny is in the group, Maya + Ethan are waiting
    insertSwipe.run(
      randomUUID(),
      userIds.jenny,
      activityIds.phipps,
      now - 6 * HOUR
    );
    insertRequest.run(
      randomUUID(),
      activityIds.phipps,
      userIds.jenny,
      "accepted",
      now - 6 * HOUR
    );
    insertMember.run(groupChats.phipps, userIds.jenny, now - 6 * HOUR);
    insertMessage.run(
      randomUUID(),
      groupChats.phipps,
      demoId,
      "Flower show opens at 1 — meet by the entrance?",
      now - 5 * HOUR
    );
    insertMessage.run(
      randomUUID(),
      groupChats.phipps,
      userIds.jenny,
      "Grabbing student tickets now. I'll bring my camera.",
      now - 4 * HOUR
    );
    insertSwipe.run(
      randomUUID(),
      userIds.maya,
      activityIds.phipps,
      now - 3 * HOUR
    );
    insertRequest.run(
      randomUUID(),
      activityIds.phipps,
      userIds.maya,
      "pending",
      now - 3 * HOUR
    );
    insertSwipe.run(
      randomUUID(),
      userIds.ethan,
      activityIds.phipps,
      now - 1 * HOUR
    );
    insertRequest.run(
      randomUUID(),
      activityIds.phipps,
      userIds.ethan,
      "pending",
      now - 1 * HOUR
    );

    // Demo is waiting on Sofia's one-seat concert ticket
    insertSwipe.run(
      randomUUID(),
      demoId,
      activityIds.philharmonic,
      now - 20 * 60_000
    );
    insertRequest.run(
      randomUUID(),
      activityIds.philharmonic,
      demoId,
      "pending",
      now - 20 * 60_000
    );

    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}
