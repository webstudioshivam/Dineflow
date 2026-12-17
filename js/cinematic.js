/* CaffCrew GSAP + Lenis layer.
   This file only animates presentation; it does not touch orders, payments or backend data. */
(function () {
  'use strict';

  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var gsap = window.gsap;
  var Lenis = window.Lenis;

  if (!gsap || reduce) return;

  if (gsap.registerPlugin && window.ScrollTrigger) {
    gsap.registerPlugin(ScrollTrigger);
  }

  /* Lenis smooth scrolling. Falls back to native scrolling if the CDN is unavailable. */
  if (Lenis && window.ScrollTrigger) {
    try {
      var lenis = new Lenis({
        duration: 1.05,
        smoothWheel: true,
        touchMultiplier: 1,
        lerp: 0.085
      });
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
      gsap.ticker.lagSmoothing(0);
      window.caffCrewLenis = lenis;
    } catch (e) {
      console.warn('CaffCrew: smooth scrolling fallback enabled.', e);
    }
  }

  function init() {
    var heroTitle = document.querySelector('.hero h1');
    var heroLead = document.querySelector('.hero .lead');
    var heroCta = document.querySelector('.hero .cta');
    var heroStage = document.querySelector('.hero .stage');

    /* Gentle hero entrance; no text/content is rewritten. */
    if (heroTitle) {
      gsap.fromTo(heroTitle,
        { autoAlpha: 0, y: 34, rotateX: -8, transformOrigin: '50% 100%' },
        { autoAlpha: 1, y: 0, rotateX: 0, duration: 1.05, ease: 'power3.out', delay: 0.12 }
      );
    }
    if (heroLead) {
      gsap.fromTo(heroLead,
        { autoAlpha: 0, y: 22 },
        { autoAlpha: 1, y: 0, duration: 0.85, ease: 'power2.out', delay: 0.32 }
      );
    }
    if (heroCta) {
      gsap.fromTo(heroCta,
        { autoAlpha: 0, y: 18 },
        { autoAlpha: 1, y: 0, duration: 0.75, ease: 'power2.out', delay: 0.48 }
      );
    }

    /* Scroll reveals on section headings only, avoiding existing animated cards. */
    if (window.ScrollTrigger) {
      document.querySelectorAll('section .head').forEach(function (el) {
        gsap.fromTo(el,
          { autoAlpha: 0, y: 30 },
          {
            autoAlpha: 1, y: 0, duration: 0.85, ease: 'power2.out',
            scrollTrigger: { trigger: el, start: 'top 86%', once: true }
          }
        );
      });

      /* Subtle depth movement on the hero demo on larger screens only. */
      if (heroStage && window.matchMedia('(min-width: 761px)').matches) {
        gsap.to(heroStage, {
          y: -22,
          ease: 'none',
          scrollTrigger: {
            trigger: '.hero',
            start: 'top top',
            end: 'bottom top',
            scrub: 0.7
          }
        });
      }

      ScrollTrigger.refresh();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
