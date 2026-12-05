import AdminDashboard from './admin/AdminDashboard';
import Account from './customer/Account';
import { Nav } from './components/Nav';
import { Hero } from './components/Hero';
import { Marquee } from './components/Marquee';
import { Events } from './components/Events';
import { Lineup } from './components/Lineup';
import { Tickets } from './components/Tickets';
import { Services } from './components/Services';
import { Gallery } from './components/Gallery';
import { Process } from './components/Process';
import { Partners } from './components/Partners';
import { Contact } from './components/Contact';
import { Footer } from './components/Footer';
import { Ambient, Reveal } from './site/effects';

export default function App() {
  if (window.location.pathname.startsWith('/admin')) return <AdminDashboard />;
  if (window.location.pathname.startsWith('/account')) return <Account />;
  return (
    <>
      <Ambient />
      <Nav />
      <main>
        <Hero />
        <Marquee />
        <Events />
        <Lineup />
        <Tickets />
        <Gallery />
        <Reveal><Services /></Reveal>
        <Reveal><Process /></Reveal>
        <Reveal><Partners /></Reveal>
        <Reveal><Contact /></Reveal>
      </main>
      <Footer />
    </>
  );
}
