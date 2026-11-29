import { useEffect, useState, type ReactElement } from 'react';
import {
  Avatar,
  Badge,
  Body1,
  Button,
  Card,
  CardFooter,
  CardHeader,
  CardPreview,
  Caption1,
  createLightTheme,
  createDarkTheme,
  Divider,
  FluentProvider,
  Image,
  Link,
  MessageBar,
  MessageBarBody,
  MessageBarTitle,
  Skeleton,
  SkeletonItem,
  Subtitle1,
  Tab,
  TabList,
  Text,
  Title1,
  Title2,
  Title3,
  Toolbar,
  ToolbarButton,
} from '@fluentui/react-components';
import {
  ArrowClockwiseRegular,
  ArrowRightRegular,
  ArrowUpRightRegular,
  DarkThemeRegular,
  HomeRegular,
  ImageRegular,
  LightbulbRegular,
  MusicNote2Regular,
  PersonRegular,
  PlayRegular,
  RadioButtonRegular,
  ShieldRegular,
  WeatherMoonRegular,
  WeatherSunnyRegular,
} from '@fluentui/react-icons';
import { api } from './api';
import type { EditorialEntry, Release, ShowEntry, SiteContent } from './api/types';
import './styles.css';

const brandRamp = {
  10: '#10231f', 20: '#17332d', 30: '#1d3b33', 40: '#24443b', 50: '#2b5146',
  60: '#396456', 70: '#4b7867', 80: '#628d79', 90: '#7da18e', 100: '#98b4a2',
  110: '#b4c7b9', 120: '#cbd8ce', 130: '#dce5de', 140: '#e9efea', 150: '#f3f7f4', 160: '#fafcfb',
};
const lightTheme = createLightTheme(brandRamp);
const darkTheme = createDarkTheme(brandRamp);

type Route = '/' | '/music' | '/broadcast' | '/dispatches' | '/signals' | '/about';
type NavItem = { route: Route; label: string; icon: ReactElement };

const siteBase = import.meta.env.BASE_URL === './' ? '/' : import.meta.env.BASE_URL;
const siteBasePrefix = siteBase.endsWith('/') ? siteBase : `${siteBase}/`;
const sitePath = (route: Route): string => route === '/' ? siteBasePrefix : `${siteBasePrefix}${route.slice(1)}`;

const navItems: NavItem[] = [
  { route: '/', label: 'Home', icon: <HomeRegular /> },
  { route: '/music', label: 'Music', icon: <MusicNote2Regular /> },
  { route: '/broadcast', label: 'Broadcast', icon: <RadioButtonRegular /> },
  { route: '/dispatches', label: 'Dispatches', icon: <LightbulbRegular /> },
  { route: '/signals', label: 'Signals', icon: <ShieldRegular /> },
  { route: '/about', label: 'About', icon: <PersonRegular /> },
];

const getRoute = (): Route => {
  const pathname = window.location.pathname;
  const path = (pathname.startsWith(siteBasePrefix) ? `/${pathname.slice(siteBasePrefix.length)}` : pathname).replace(/\/$/, '') || '/';
  return navItems.some((item) => item.route === path) ? (path as Route) : '/';
};

function App() {
  const [route, setRoute] = useState<Route>(getRoute());
  const [themePreference, setThemePreference] = useState<'light' | 'dark' | 'system'>(() => {
    const preference = window.localStorage.getItem('app-theme');
    return preference === 'light' || preference === 'dark' ? preference : 'system';
  });
  const [systemDark, setSystemDark] = useState(() => typeof window.matchMedia === 'function' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  const dark = themePreference === 'dark' || (themePreference === 'system' && systemDark);

  useEffect(() => {
    const onPopState = () => setRoute(getRoute());
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    if (themePreference !== 'system' || typeof window.matchMedia !== 'function') return;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (event: MediaQueryListEvent) => setSystemDark(event.matches);
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, [themePreference]);

  const navigate = (nextRoute: Route) => {
    window.history.pushState({}, '', sitePath(nextRoute));
    setRoute(nextRoute);
  };
  const toggleTheme = () => {
    const preferences = ['system', 'light', 'dark'] as const;
    const currentIndex = preferences.indexOf(themePreference);
    const next = preferences[(currentIndex + 1) % preferences.length];
    window.localStorage.setItem('app-theme', next);
    setThemePreference(next);
  };

  return (
    <FluentProvider theme={dark ? darkTheme : lightTheme} className={dark ? 'app-provider app-provider--dark' : 'app-provider'}>
      <div className="site-root">
        <Header dark={dark} themePreference={themePreference} onToggleTheme={toggleTheme} />
        <nav className="site-nav" aria-label="Main navigation">
          <TabList selectedValue={route} onTabSelect={(_, data) => navigate(data.value as Route)}>
            {navItems.map((item) => <Tab key={item.route} value={item.route} icon={item.icon}>{item.label}</Tab>)}
          </TabList>
        </nav>
        <main className="site-main">{renderPage(route, navigate)}</main>
        <Footer />
      </div>
    </FluentProvider>
  );
}

function Header({ dark, themePreference, onToggleTheme }: { dark: boolean; themePreference: 'light' | 'dark' | 'system'; onToggleTheme: () => void }) {
  return (
    <header className="site-header">
      <Link href={sitePath('/')} onClick={(event) => { event.preventDefault(); window.history.pushState({}, '', sitePath('/')); window.dispatchEvent(new PopStateEvent('popstate')); }} className="brand-link" aria-label="Beaten Hills home">
        <Avatar name="Beaten Hills" initials="BH" color="brand" /><Subtitle1>Beaten Hills</Subtitle1>
      </Link>
      <Toolbar size="small">
        <Caption1 className="header-note">Amen Records presents</Caption1>
        <ToolbarButton aria-label={`Change colour theme, currently ${themePreference}`} icon={dark ? <WeatherSunnyRegular /> : <WeatherMoonRegular />} onClick={onToggleTheme} />
      </Toolbar>
    </header>
  );
}

function Footer() {
  return <footer className="site-footer"><Divider /><div><Caption1>Beaten Hills · Amen Records</Caption1><Caption1>Music · Culture · Cybersecurity</Caption1></div></footer>;
}

function Hero({ eyebrow, title, subtitle, actions }: { eyebrow: string; title: string; subtitle: string; actions?: ReactElement }) {
  return <Card className="hero-card" appearance="filled-alternative"><div className="hero-mesh" aria-hidden="true" /><Text className="overline">{eyebrow}</Text><Title1>{title}</Title1><Body1 className="hero-subtitle">{subtitle}</Body1>{actions && <div className="hero-actions">{actions}</div>}</Card>;
}

function RadioFeature() {
  return <Card className="radio-card" appearance="filled"><div className="radio-copy"><Badge appearance="tint" color="important" icon={<span className="live-dot" />}>CHANNEL OPEN</Badge><Title2>Beaten Hills Radio</Title2><Body1>Bossa warmth. Jazz corners. Dub pressure. Club rap after dark.</Body1><Link href="https://soundcloud.com/beatenhills" target="_blank" rel="noreferrer" className="inline-link">Open the channel on SoundCloud <ArrowUpRightRegular /></Link></div><div className="radio-art"><Image src="https://picsum.photos/seed/beaten-hills-radio/960/640" alt="Abstract example artwork for the Beaten Hills radio channel" fit="cover" /><div className="play-mark"><PlayRegular /></div></div></Card>;
}

function SectionHeading({ icon, title, hint }: { icon: ReactElement; title: string; hint: string }) {
  return <div className="section-heading"><Title2>{icon}{title}</Title2><Caption1>{hint}</Caption1></div>;
}

function formatEditorialDate(value?: string): string | undefined {
  if (!value) return undefined;
  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  const date = dateOnly
    ? new Date(Date.UTC(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3])))
    : new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('en', { day: 'numeric', month: 'long', timeZone: 'UTC', year: 'numeric' }).format(date);
}

function EditorialCard({ entry, article = false }: { entry: EditorialEntry; article?: boolean }) {
  return <Card className={article ? 'editorial-card article-card' : 'editorial-card'}>{entry.image && <CardPreview className="editorial-card-image"><Image src={entry.image} alt={`${entry.title} editorial image`} fit="cover" /></CardPreview>}<CardHeader header={<Badge appearance="tint">{entry.category}</Badge>} /><Title3>{entry.title}</Title3><Body1>{entry.body}</Body1><CardFooter><Caption1>{[formatEditorialDate(entry.date), entry.meta].filter(Boolean).join(' · ')}</Caption1><ArrowRightRegular /></CardFooter></Card>;
}

function pickFeaturedRelease(releases: Release[]): Release | undefined {
  return releases.find((release) => release.featured) ?? releases[0];
}

function Home({ navigate }: { navigate: (route: Route) => void }) {
  const { state, content } = useContent();
  return <><Hero eyebrow="Amen Records presents · An internet radio magazine" title="Stay close to the signal." subtitle="Experimental rap for the late hours. Dispatches from culture. Notes from the digital edge." actions={<><Button appearance="primary" icon={<RadioButtonRegular />} onClick={() => navigate('/broadcast')}>Enter the broadcast</Button><Button appearance="secondary" icon={<ArrowRightRegular />} onClick={() => navigate('/dispatches')}>Read Dispatches</Button></>} /><RadioFeature /><LatestReleaseFeature state={state} release={content ? pickFeaturedRelease(content.releases) : undefined} navigate={navigate} /><section><SectionHeading icon={<LightbulbRegular />} title="From the magazine" hint="Beaten Hills · Amen Records" /><div className="card-grid">{[{ label: 'CULTURE DESK', title: 'The world, in short form.', body: 'Bite-sized celebrity and culture writing, with context beyond the headline.', route: '/dispatches', image: 'https://picsum.photos/seed/beaten-hills-culture/960/540' }, { label: 'CYBERSECURITY', title: 'Read the signal, not the noise.', body: 'Plainspoken notes on privacy, trust, and digital life.', route: '/signals', image: 'https://picsum.photos/seed/beaten-hills-signal/960/540' }, { label: 'THE SOUND', title: 'Rough edges. Clear words.', body: 'A little bossa, jazz, blues, and dub around a low, raspy bassline.', route: '/music' }].map((entry) => <Card key={entry.title} className="editorial-card magazine-card">{entry.image && <CardPreview className="editorial-card-image"><Image src={entry.image} alt={`${entry.label.toLowerCase()} editorial image`} fit="cover" /></CardPreview>}<Badge appearance="tint">{entry.label}</Badge><Title3>{entry.title}</Title3><Body1>{entry.body}</Body1><Button appearance="subtle" icon={<ArrowRightRegular />} onClick={() => navigate(entry.route as Route)}>Enter the {entry.route === '/music' ? 'music' : entry.route.slice(1)}</Button></Card>)}</div></section><ShowsFeature state={state} shows={content?.shows ?? []} navigate={navigate} /></>;
}

function DataView({ content, kind, title, subtitle, eyebrow, hint }: { content: SiteContent; kind: 'releases' | 'shows' | 'dispatches' | 'signals'; title: string; subtitle: string; eyebrow: string; hint: string }) {
  const entries = content[kind];
  if (entries.length === 0) return <><section className="editorial-heading"><Text className="overline">{eyebrow}</Text><Title1>{title}</Title1><Body1 className="reading-copy">{subtitle}</Body1></section><EmptyState title={kind === 'shows' ? 'No upcoming dates' : `No ${kind} published yet`} /></>;
  return <><section className="editorial-heading"><Text className="overline">{eyebrow}</Text><Title1>{title}</Title1><Body1 className="reading-copy">{subtitle}</Body1></section><section><SectionHeading icon={kind === 'signals' ? <ShieldRegular /> : kind === 'dispatches' ? <LightbulbRegular /> : kind === 'shows' ? <RadioButtonRegular /> : <MusicNote2Regular />} title={kind === 'releases' ? 'Releases' : kind === 'shows' ? 'Live dates' : kind === 'dispatches' ? 'The latest' : 'Read the signal'} hint={hint} /><div className={kind === 'releases' ? 'release-grid' : 'card-grid'}>{entries.map((entry) => kind === 'releases' ? <ReleaseCard key={entry.id} release={entry as Release} /> : kind === 'shows' ? <ShowCard key={entry.id} show={entry as ShowEntry} /> : <EditorialCard key={entry.id} entry={entry as EditorialEntry} article={kind === 'dispatches'} />)}</div></section>{(kind === 'dispatches' || kind === 'signals') && <MessageBar intent="info"><MessageBarBody><MessageBarTitle>Example content</MessageBarTitle>These cards are format examples, not actual published records or current-news claims.</MessageBarBody></MessageBar>}</>;
}

function ReleaseCard({ release }: { release: Release }) {
  return <Card className="release-card"><CardPreview><Image src={release.image} alt={`${release.title} example artwork`} fit="cover" /></CardPreview><CardHeader header={<Badge appearance="tint">{release.label}</Badge>} description={release.title} /><Body1>{release.description}</Body1><CardFooter><Caption1>{formatEditorialDate(release.date)}</Caption1><Link href={release.listeningUrl} target="_blank" rel="noreferrer">Listen on SoundCloud <ArrowUpRightRegular /></Link></CardFooter></Card>;
}

function ShowCard({ show }: { show: ShowEntry }) {
  return <Card className="editorial-card show-card"><Badge appearance="tint" icon={<RadioButtonRegular />}>{show.date}</Badge><Title3>{show.title}</Title3><Body1>{show.venue} · {show.location}</Body1>{show.ticketUrl && <CardFooter><Link href={show.ticketUrl} target="_blank" rel="noreferrer">Tickets <ArrowUpRightRegular /></Link></CardFooter>}</Card>;
}

function LatestReleaseFeature({ state, release, navigate }: { state: 'loading' | 'error' | 'data'; release?: Release; navigate: (route: Route) => void }) {
  return <section><SectionHeading icon={<MusicNote2Regular />} title="Latest release" hint="Published through Notion" />{state === 'loading' ? <LoadingState /> : state === 'error' ? <ErrorState /> : release ? <div className="release-grid"><ReleaseCard release={release} /></div> : <Card className="empty-card"><ImageRegular className="empty-icon" /><Title3>No featured release yet</Title3><Body1>Published release details will appear here when they are selected in Notion.</Body1><Button appearance="primary" icon={<MusicNote2Regular />} onClick={() => navigate('/music')}>Explore the music</Button></Card>}</section>;
}

function ShowsFeature({ state, shows, navigate }: { state: 'loading' | 'error' | 'data'; shows: ShowEntry[]; navigate: (route: Route) => void }) {
  const upcoming = shows.filter((show) => Number.isNaN(Date.parse(show.date)) || Date.parse(show.date) >= Date.now()).slice(0, 3);
  return <section><SectionHeading icon={<RadioButtonRegular />} title="Upcoming dates" hint="Only confirmed dates appear here" />{state === 'loading' ? <LoadingState /> : state === 'error' ? <ErrorState /> : upcoming.length ? <div className="card-grid">{upcoming.map((show) => <ShowCard key={show.id} show={show} />)}</div> : <Card className="empty-card"><ImageRegular className="empty-icon" /><Title3>No upcoming dates</Title3><Body1>When a show is confirmed, its date and ticket link will appear here.</Body1><Button appearance="primary" icon={<MusicNote2Regular />} onClick={() => navigate('/music')}>Listen to the music</Button></Card>}</section>;
}

function LoadingState() { return <div className="state-card"><Skeleton><SkeletonItem /><SkeletonItem /><SkeletonItem /></Skeleton><Caption1>Loading the latest example content</Caption1></div>; }
function ErrorState() { return <MessageBar intent="error"><MessageBarBody><MessageBarTitle>Content unavailable</MessageBarTitle>The example content could not be loaded. <Button appearance="primary" size="small" icon={<ArrowClockwiseRegular />} onClick={() => window.location.reload()}>Try again</Button></MessageBarBody></MessageBar>; }
function EmptyState({ title }: { title: string }) { return <Card className="empty-card"><ImageRegular className="empty-icon" /><Title3>{title}</Title3><Body1>Notion records will appear here when the creator publishes them. This purposeful empty state keeps the site readable in the meantime.</Body1><Button appearance="primary" icon={<MusicNote2Regular />} onClick={() => { window.history.pushState({}, '', sitePath('/music')); window.dispatchEvent(new PopStateEvent('popstate')); }}>Visit the music</Button></Card>; }

function useContent(): { state: 'loading' | 'error' | 'data'; content: SiteContent | null } {
  const [state, setState] = useState<'loading' | 'error' | 'data'>('loading');
  const [content, setContent] = useState<SiteContent | null>(null);
  useEffect(() => { let active = true; api.getSiteContent().then((value) => { if (active) { setContent(value); setState('data'); } }).catch(() => { if (active) setState('error'); }); return () => { active = false; }; }, []);
  return { state, content };
}

function ContentPage(props: { kind: 'releases' | 'shows' | 'dispatches' | 'signals'; title: string; subtitle: string; eyebrow: string; hint: string }) {
  const result = useContent();
  if (result.state === 'loading') return <LoadingState />;
  if (result.state === 'error') return <ErrorState />;
  return <DataView {...props} content={result.content ?? { releases: [], shows: [], dispatches: [], signals: [], broadcasts: [], profile: { biography: '', links: [] } }} />;
}

function Broadcast({ navigate }: { navigate: (route: Route) => void }) { const result = useContent(); return <><section className="editorial-heading"><Text className="overline">Beaten Hills · Transmission 001</Text><Title1>Broadcast</Title1><Body1 className="reading-copy">A frequency for the in-between. Press play, stay a while.</Body1></section><RadioFeature /><section><SectionHeading icon={<RadioButtonRegular />} title="Between broadcasts" hint="A living notebook" />{result.state === 'loading' ? <LoadingState /> : result.state === 'error' ? <ErrorState /> : result.content?.broadcasts.length ? <div className="card-grid">{result.content.broadcasts.map((entry) => <EditorialCard key={entry.id} entry={entry} />)}</div> : <EmptyState title="No broadcast notes yet" />}</section><ShowsFeature state={result.state} shows={result.content?.shows ?? []} navigate={navigate} /><MessageBar intent="info">SoundCloud is the listening source. Broadcast notes are published separately so the channel can stay current without changing the player.</MessageBar></>; }

function About({ navigate }: { navigate: (route: Route) => void }) {
  const result = useContent();
  const profile = result.content?.profile;
  return <div className="about-grid"><section><Text className="overline">Beaten Hills · Amen Records</Text><SectionHeading icon={<PersonRegular />} title="About Beaten Hills" hint="Artist profile" /><Body1 className="reading-copy">A frequency, not a face. Music and words for people listening between the lines.</Body1>{result.state === 'loading' ? <LoadingState /> : result.state === 'error' ? <ErrorState /> : profile?.biography ? <Body1>{profile.biography}</Body1> : <EmptyState title="Artist profile coming soon" />}{profile?.links.map((link) => <Link key={link.url} href={link.url} target="_blank" rel="noreferrer">{link.label} <ArrowUpRightRegular /></Link>)}<Divider /><SectionHeading icon={<RadioButtonRegular />} title="The magazine" hint="Music first, context always" /><Body1>Broadcasts, Dispatches, and Signals share one home: music first, culture with context, and cybersecurity without the noise.</Body1><Button appearance="primary" icon={<ArrowRightRegular />} onClick={() => navigate('/broadcast')}>Enter the broadcast</Button></section>{profile?.image && <Card className="about-image"><Image src={profile.image} alt={profile.altText ?? 'Editorial image supplied for the artist profile'} fit="cover" /><Caption1>{result.state === 'data' ? 'Artist image · supplied through Notion' : 'Illustrative example image'}</Caption1></Card>}</div>;
}

function renderPage(route: Route, navigate: (route: Route) => void) { switch (route) { case '/': return <Home navigate={navigate} />; case '/music': return <><ContentPage kind="releases" title="Music" eyebrow="Amen Records · The sound" subtitle="Bossa in the bones. Jazz in the corners. Dub pressure under the words." hint="Notion source · Build-time publish" /><RadioFeature /></>; case '/broadcast': return <Broadcast navigate={navigate} />; case '/dispatches': return <ContentPage kind="dispatches" title="Dispatches" eyebrow="Culture desk · Short reads" subtitle="Small observations from the loudest rooms and the quiet spaces around them." hint="Celebrity · Culture · Internet" />; case '/signals': return <ContentPage kind="signals" title="Signals" eyebrow="Cybersecurity · Digital life" subtitle="Notes on trust, privacy, and the systems humming underneath everyday life." hint="Cybersecurity, without the noise" />; case '/about': return <About navigate={navigate} />; } }

export default App;