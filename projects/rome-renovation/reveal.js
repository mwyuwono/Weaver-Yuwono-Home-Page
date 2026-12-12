// Keep the existing comparisons available even without WebGL.
const heading = [...document.querySelectorAll('#case-root .case-heading')]
  .find(node => node.textContent.trim() === 'The courtyard');
if (heading) {
  const tour = document.createElement('div');
  tour.className = 'rr-tour';
  tour.innerHTML = `
    <article aria-label="From the street to the courtyard">
      <header>
        <div class="tour-phase" role="group" aria-label="Compare the house">
          <button aria-pressed="true" disabled>As built</button>
          <button aria-pressed="false" disabled>Proposed</button>
        </div>
        <span class="hint">Scroll to explore ↓</span></header>
      <section aria-label="Three-dimensional drawing of the house">
        <span class="loading">Loading the house…</span>
      </section>
      <footer>
        <i></i>
        <div aria-live="polite">
          <h3 class="tour-title">The street front</h3>
          <p class="tour-desc"></p>
        </div>
        <nav aria-label="View the house">
          <button>Street</button><button>Gallery</button><button>Courtyard</button><button>Piazza</button>
        </nav>
      </footer>
    </article>`;
  heading.after(tour);
  const observer = new IntersectionObserver(async ([entry]) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    try {
      const [THREE, {objects}, {mount}] = await Promise.all([
        import('https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.module.js'),
        import('./house/geometry.js'),
        import('./house/scene.js')
      ]);
      mount(THREE, objects);
    } catch (error) {
      tour.remove();
      console.warn('Exterior unavailable', error);
    }
  }, {rootMargin:'1200px'});
  observer.observe(tour);
}
