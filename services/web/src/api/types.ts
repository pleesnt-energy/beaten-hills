export type Release = {
  id: string;
  title: string;
  description: string;
  date?: string;
  image: string;
  listeningUrl: string;
  label: string;
  featured?: boolean;
};

export type EditorialEntry = {
  id: string;
  category: string;
  title: string;
  body: string;
  meta: string;
  date?: string;
  image?: string;
};

export type ShowEntry = {
  id: string;
  title: string;
  date: string;
  venue: string;
  location: string;
  ticketUrl?: string;
};

export type ArtistProfile = {
  biography: string;
  image?: string;
  altText?: string;
  links: Array<{ label: string; url: string }>;
};

export type SiteContent = {
  releases: Release[];
  shows: ShowEntry[];
  dispatches: EditorialEntry[];
  signals: EditorialEntry[];
  broadcasts: EditorialEntry[];
  profile: ArtistProfile;
};

export interface ApiClient {
  getSiteContent(): Promise<SiteContent>;
}