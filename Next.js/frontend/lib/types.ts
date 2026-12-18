export type Person = {
  id: number;
  firstName: string;
  lastName: string;
  headline: string;
  location: string;
  avatarUrl: string;
};

export type Experience = {
  id: number;
  company: string;
  position: string;
  startDate: string;
  endDate: string;
  description: string;
};

export type Education = {
  id: number;
  school: string;
  specialty: string;
  startYear: number;
  endYear: number;
};

export type Profile = Person & {
  coverUrl: string;
  about: string;
  skills: string[];
  experience: Experience[];
  education: Education[];
  followersCount: number;
  followedByMe: boolean;
  endorsements: { skill: string; count: number; endorsedByMe: boolean }[];
  connectionsCount: number;
  connection: {
    id: number;
    senderId: number;
    status: "accepted" | "pending";
  } | null;
};

export type Contact = Person & { connectionId: number };

export type Message = {
  id: number;
  senderId: number;
  receiverId: number;
  read: boolean;
  text: string;
  createdAt: string;
};

export type Conversation = Contact & { lastMessage: Message | null; unreadCount: number };

export type Job = {
  id: number;
  company: string;
  title: string;
  description: string;
  location: string;
  type: "remote" | "office" | "hybrid";
  requirements: string[];
  createdAt: string;
  savedByMe: boolean;
  appliedByMe: boolean;
};

export type Post = {
  id: number;
  author: Person;
  text: string;
  imageUrl: string;
  createdAt: string;
  updatedAt: string;
  bookmarkedByMe: boolean;
  repostedByMe: boolean;
  repostsCount: number;
  sharedBy?: Person;
  sharedAt?: string;
  following: boolean;
  likedByMe: boolean;
  likesCount: number;
  commentsCount: number;
};

export type PostComment = {
  id: number;
  author: Person;
  text: string;
  createdAt: string;
};

export type Notice = {
  id: number;
  type: "like" | "comment" | "request" | "accepted";
  fromUser: Person;
  read: boolean;
  postId?: number;
  createdAt: string;
};
