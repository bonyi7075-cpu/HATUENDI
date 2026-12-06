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
import { Account, ResetPassword, VerifyEmail } from './components/Account';
import { OrganiserPortal } from './components/OrganiserPortal';
import { AdminPortal } from './components/AdminPortal';
import { GateScanner } from './components/GateScanner';

export default function App() {
  const path = window.location.pathname;
  if (path === '/verify-email') return <VerifyEmail />;
  if (path === '/reset-password') return <ResetPassword />;
  if (path === '/account' || path === '/checkout/result') return <Account />;
  if (path === '/organiser') return <OrganiserPortal />;
  if (path === '/admin') return <AdminPortal />;
  if (path === '/gate') return <GateScanner />;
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
