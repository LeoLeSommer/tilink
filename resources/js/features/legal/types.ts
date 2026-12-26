export type LegalIdentity = {
  name: string;
  siret: string;
  address: string;
  email: string;
  hostName: string;
  hostAddress: string;
};

export type LegalDocumentKey = "notice" | "terms" | "privacy";

export type LegalSection = {
  heading: string;
  paragraphs: string[];
};
