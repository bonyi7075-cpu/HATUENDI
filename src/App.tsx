import { Nav } from './components/Nav';
import { Hero } from './components/Hero';
import { Events } from './components/Events';
import { TicketStore } from './components/TicketStore';
import { PlatformExperience } from './components/PlatformExperience';
import { Contact } from './components/Contact';
import { Footer } from './components/Footer';
import { Ambient, Reveal } from './site/effects';

export default function App() {
  return (
    <>
      <Ambient />
      <Nav />
      <main>
        <Hero />
        <Events />
        <TicketStore />
        <PlatformExperience />
        <Reveal><Contact /></Reveal>
      </main>
      <Footer />
    </>
  );
}
