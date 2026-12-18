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
  text: string;
  createdAt: string;
};

export type Conversation = Contact & { lastMessage: Message | null };

export type Job = {
  id: number;
  company: string;
  title: string;
  description: string;
  location: string;
  type: "remote" | "office" | "hybrid";
  requirements: string[];
  createdAt: string;
  appliedByMe: boolean;
};
