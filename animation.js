/* Animations para sa portfolio. Walay usbon sa style.css. */
(() => {
    // Ayaw i-animate kung gi-off sa user ang motion sa iyang device
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (!('IntersectionObserver' in window) || !Element.prototype.animate) return;

    const ease = 'cubic-bezier(0.16, 1, 0.3, 1)';

    function fadeUp(el, delay = 0) {
        el.style.opacity = '';
        el.animate(
            [{ opacity: 0, translate: '0 40px' }, { opacity: 1, translate: '0 0' }],
            { duration: 800, delay, easing: ease, fill: 'backwards' }
        );
    }

    /* 1. Hero: sunod-sunod nga pag-gawas sa text */
    document.querySelectorAll('.hero-text > *').forEach((el, i) => fadeUp(el, i * 180));

    /* 2. Typing effect sa "Graphic Designer & Web Developer" */
    const title = document.querySelector('.hero-text h2');
    if (title) {
        const text = title.textContent.trim().replace(/\s+/g, ' ');
        title.setAttribute('aria-label', text);
        title.style.minHeight = title.offsetHeight + 'px';
        title.textContent = '';
        let i = 0;
        setTimeout(function type() {
            title.textContent = text.slice(0, ++i);
            if (i < text.length) setTimeout(type, 55);
            else title.style.minHeight = '';
        }, 700);
    }

    /* 3. Scroll reveal: mogawas ang mga section ug card inig scroll */
    const targets = document.querySelectorAll(
        '.about-text > *, section:not(.about-section) > .section-subtitle, section h2:not(.hero-text h2), ' +
        '.skills-section > p, .systems-intro, .skill-card, .project-card, ' +
        '.system-card, .edu-card, .contact-card'
    );

    const observer = new IntersectionObserver(entries => {
        let order = 0;
        entries.forEach(entry => {
            if (!entry.isIntersecting) return;
            fadeUp(entry.target, order++ * 120);
            observer.unobserve(entry.target);
        });
    }, { threshold: 0.15 });

    targets.forEach(el => {
        el.style.opacity = '0';
        observer.observe(el);
    });
})();