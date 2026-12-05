export type Audience = "everyone" | "undergrad" | "grad";
export type TimeMode = "exact" | "flexible" | "range" | "tbd";
export type ActivityStatus = "open" | "full" | "cancelled";
export type ChatKind = "direct" | "group";

export interface User {
  id: string;
  email: string;
  name: string;
  year: string;
  major: string;
  bio: string;
  interests: string[];
  photos: string[];
  age: number | null;
  gender: string | null;
  relationshipStatus: string | null;
  showRelationship: boolean;
  openToDating: boolean;
  onboarded: boolean;
  createdAt: number;
}

export interface PublicUser {
  id: string;
  name: string;
  year: string;
  major: string;
  bio: string;
  interests: string[];
  photos: string[];
  age: number | null;
  gender: string | null;
  relationshipStatus: string | null;
  openToDating: boolean;
}

export interface Activity {
  id: string;
  title: string;
  category: string;
  description: string;
  location: string;
  startsAt: number;
  endsAt: number | null;
  timeMode: TimeMode;
  flexMinutes: number;
  audience: Audience;
  photos: string[];
  capacity: number;
  autoAccept: boolean;
  hideMembers: boolean;
  status: ActivityStatus;
  acceptedCount: number;
  host: PublicUser;
  createdAt: number;
}

export interface PublicProfile {
  user: PublicUser;
  plans: Activity[];
}

export interface SeenSwipe {
  activity: Activity;
  direction: "left" | "right";
  swipedAt: number;
  requestStatus: "pending" | "accepted" | "declined" | null;
}

export interface IncomingRequest {
  id: string;
  status: "pending" | "accepted" | "declined";
  createdAt: number;
  user: PublicUser;
  activity: {
    id: string;
    title: string;
    category: string;
    startsAt: number;
  };
  chatId: string | null;
}

export interface ChatSummary {
  id: string;
  kind: ChatKind;
  activityId: string;
  activityTitle: string;
  category: string;
  startsAt: number;
  members: PublicUser[];
  memberCount: number;
  lastText: string | null;
  lastAt: number | null;
  lastSenderName: string | null;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderPhoto: string | null;
  text: string;
  createdAt: number;
}

export interface MyData {
  posted: Array<{
    activity: Activity;
    pendingCount: number;
  }>;
  joined: Array<{
    activity: Activity;
    chatId: string | null;
    status: "accepted" | "pending";
  }>;
}
