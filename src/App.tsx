import { Nav } from './components/Nav';
import { Hero } from './components/Hero';
import { Events } from './components/Events';
import { TicketStore } from './components/TicketStore';
import { Experience } from './components/Experience';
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
        <Experience />
        <TicketStore />
        <Reveal><Contact /></Reveal>
      </main>
      <Footer />
    </>
  );
}
