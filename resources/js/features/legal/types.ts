export type LegalIdentity = {
  name: string;
  siret: string;
  address: string;
  email: string;
  phone: string;
  hostName: string;
  hostAddress: string;
  hostPhone: string;
};

export type LegalDocumentKey = "notice" | "terms" | "privacy";

export type LegalSection = {
  heading: string;
  paragraphs: string[];
};
