"use client";
import { useEffect, useRef, useState } from "react";
import { Menu, SiteNav, SiteFooter, useShop, Cart } from "./shop";
export default function Home() {
  const shop = useShop(),
    [down, setDown] = useState(false),
    typed = useRef();
  useEffect(() => {
    const scroll = () => setDown(scrollY > 45);
    scroll();
    addEventListener("scroll", scroll);
    let instance,
      alive = true;
    import("typed.js").then(({ default: Typed }) => {
      if (alive && matchMedia("(prefers-reduced-motion: reduce)").matches)
        typed.current.textContent = "Brewed with love in Portland.";
      else if (alive)
        instance = new Typed(typed.current, {
          strings: [
            "Every cup tells a story.",
            "Ethically sourced. Small-batch roasted.",
            "Where community meets craft.",
            "Brewed with love in Portland.",
          ],
          typeSpeed: 55,
          loop: true,
        });
    });
    return () => {
      alive = false;
      instance?.destroy();
      removeEventListener("scroll", scroll);
    };
  }, []);
  return (
    <>
      {" "}
      <SiteNav shop={shop} home down={down} />
      <section id="hero" className="hero-section">
        <div className="hero-overlay"></div>
        <div className="hero-content rellax" data-rellax-speed="-2">
          <p className="hero-tagline">EST. 2018 &mdash; ARTISAN COFFEE</p>
          <h1 className="hero-title">
            Where Every Cup
            <br />
            Tells a Story
          </h1>
          <p className="hero-subtitle">
            <span ref={typed} />
          </p>
          <a href="#menu" className="btn btn-gold btn-lg">
            Explore Our Menu
          </a>
        </div>
        <div className="hero-scroll-indicator rellax" data-rellax-speed="3">
          <a href="#about">
            <i className="fa-solid fa-chevron-down"></i>
          </a>
        </div>
      </section>
      <section id="about" className="section-padding">
        <div className="container">
          <div className="row align-items-center g-5">
            <div className="col-lg-6">
              <div
                className="about-text"
                data-aos="fade-right"
                data-aos-duration="800"
                data-aos-delay="100"
              >
                <p className="section-label">Our Story</p>
                <h2 className="section-title">
                  Crafted With Passion Since 2018
                </h2>
                <p className="about-lead">
                  The Coffeeist was born from a simple belief: that a great cup
                  of coffee can change the course of your day.
                </p>
                <p>
                  What started as a small corner cafe has grown into a beloved
                  community gathering place. We source our beans directly from
                  sustainable farms in Ethiopia, Colombia, and Guatemala,
                  roasting them in small batches to bring out their unique
                  flavor profiles.
                </p>
                <p>
                  Every drink we serve is made with care, precision, and a deep
                  respect for the craft. From our signature espresso blends to
                  our seasonal specialties, we are committed to delivering an
                  experience that goes beyond the cup.
                </p>
                <div className="about-stats">
                  <div className="stat-item">
                    <span className="stat-number">9+</span>
                    <span className="stat-label">Years Brewing</span>
                  </div>
                  <div className="stat-item">
                    <span className="stat-number">50k+</span>
                    <span className="stat-label">Cups Served</span>
                  </div>
                  <div className="stat-item">
                    <span className="stat-number">12</span>
                    <span className="stat-label">Bean Origins</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="col-lg-6">
              <div
                className="about-image-wrapper"
                data-aos="fade-left"
                data-aos-duration="800"
                data-aos-delay="200"
              >
                <img
                  src="/beans.jpg"
                  alt="Freshly roasted coffee beans being inspected"
                  className="about-image"
                  loading="lazy"
                />
                <div className="about-image-accent"></div>
              </div>
            </div>
          </div>
        </div>
      </section>
      <section id="menu" className="section-padding bg-cream">
        <div className="container">
          <div
            className="text-center mb-5"
            data-aos="fade-up"
            data-aos-duration="600"
          >
            <p className="section-label">Our Menu</p>
            <h2 className="section-title">Handcrafted Selections</h2>
            <p className="section-subtitle">
              Each item is prepared fresh daily with the finest ingredients
            </p>
          </div>
          <Menu shop={shop} />{" "}
        </div>
      </section>{" "}
      <section id="features" className="section-padding">
        <div className="container">
          <div
            className="text-center mb-5"
            data-aos="fade-up"
            data-aos-duration="600"
          >
            <p className="section-label">Why Choose Us</p>
            <h2 className="section-title">The Coffeeist Difference</h2>
          </div>
          <div className="row g-4">
            <div
              className="col-md-6 col-lg-3"
              data-aos="fade-up"
              data-aos-duration="500"
              data-aos-delay="0"
            >
              <div className="feature-card hvr-grow">
                <div className="feature-icon">
                  <i className="fa-solid fa-seedling"></i>
                </div>
                <h3>Ethically Sourced</h3>
                <p>
                  We partner directly with sustainable farms across Ethiopia,
                  Colombia, and Guatemala to ensure fair trade and exceptional
                  quality.
                </p>
              </div>
            </div>
            <div
              className="col-md-6 col-lg-3"
              data-aos="fade-up"
              data-aos-duration="500"
              data-aos-delay="100"
            >
              <div className="feature-card hvr-grow">
                <div className="feature-icon">
                  <i className="fa-solid fa-fire-flame-curved"></i>
                </div>
                <h3>Freshly Roasted</h3>
                <p>
                  Our beans are roasted in small batches every week right here
                  in our cafe, ensuring peak freshness and flavor in every cup.
                </p>
              </div>
            </div>
            <div
              className="col-md-6 col-lg-3"
              data-aos="fade-up"
              data-aos-duration="500"
              data-aos-delay="200"
            >
              <div className="feature-card hvr-grow">
                <div className="feature-icon">
                  <i className="fa-solid fa-mug-saucer"></i>
                </div>
                <h3>Crafted With Care</h3>
                <p>
                  Every beverage is prepared by trained baristas who take pride
                  in their craft, from latte art to precise extraction times.
                </p>
              </div>
            </div>
            <div
              className="col-md-6 col-lg-3"
              data-aos="fade-up"
              data-aos-duration="500"
              data-aos-delay="300"
            >
              <div className="feature-card hvr-grow">
                <div className="feature-icon">
                  <i className="fa-solid fa-truck-fast"></i>
                </div>
                <h3>Fast Delivery</h3>
                <p>
                  Enjoy our full menu delivered to your doorstep in 30-45
                  minutes. Fresh, hot, and ready when you are.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
      <section className="parallax-divider">
        <div className="parallax-overlay"></div>
        <div
          className="parallax-content"
          data-aos="zoom-in"
          data-aos-duration="800"
        >
          <h2>Coffee is a language in itself.</h2>
          <p>&mdash; Jackie Chan</p>
        </div>
      </section>
      <section id="testimonials" className="section-padding bg-cream">
        <div className="container">
          <div
            className="text-center mb-5"
            data-aos="fade-up"
            data-aos-duration="600"
          >
            <p className="section-label">Testimonials</p>
            <h2 className="section-title">What Our Customers Say</h2>
          </div>
          <div className="row g-4 justify-content-center">
            <div
              className="col-md-6 col-lg-4"
              data-aos="fade-up"
              data-aos-duration="500"
              data-aos-delay="0"
            >
              <div className="testimonial-card hvr-float">
                <div className="testimonial-stars">
                  <i className="fa-solid fa-star"></i>
                  <i className="fa-solid fa-star"></i>
                  <i className="fa-solid fa-star"></i>
                  <i className="fa-solid fa-star"></i>
                  <i className="fa-solid fa-star"></i>
                </div>
                <p className="testimonial-text">
                  "The Vanilla Cold Brew is absolutely incredible. I've tried
                  cold brews all over the city and nothing comes close. The
                  atmosphere is warm and welcoming — it's my go-to spot for
                  weekend mornings."
                </p>
                <div className="testimonial-author">
                  <div className="testimonial-avatar">SR</div>
                  <div>
                    <h4>Sarah Reynolds</h4>
                    <span>Regular since 2020</span>
                  </div>
                </div>
              </div>
            </div>
            <div
              className="col-md-6 col-lg-4"
              data-aos="fade-up"
              data-aos-duration="500"
              data-aos-delay="100"
            >
              <div className="testimonial-card hvr-float">
                <div className="testimonial-stars">
                  <i className="fa-solid fa-star"></i>
                  <i className="fa-solid fa-star"></i>
                  <i className="fa-solid fa-star"></i>
                  <i className="fa-solid fa-star"></i>
                  <i className="fa-solid fa-star"></i>
                </div>
                <p className="testimonial-text">
                  "The Coffeeist changed my mornings forever. The Hazelnut Latte
                  is perfection, and the butter croissants are the best I've had
                  outside of Paris. The staff remembers my name — that means
                  everything."
                </p>
                <div className="testimonial-author">
                  <div className="testimonial-avatar">MK</div>
                  <div>
                    <h4>Marcus Kim</h4>
                    <span>Regular since 2019</span>
                  </div>
                </div>
              </div>
            </div>
            <div
              className="col-md-6 col-lg-4"
              data-aos="fade-up"
              data-aos-duration="500"
              data-aos-delay="200"
            >
              <div className="testimonial-card hvr-float">
                <div className="testimonial-stars">
                  <i className="fa-solid fa-star"></i>
                  <i className="fa-solid fa-star"></i>
                  <i className="fa-solid fa-star"></i>
                  <i className="fa-solid fa-star"></i>
                  <i className="fa-solid fa-star-half-stroke"></i>
                </div>
                <p className="testimonial-text">
                  "I work remotely and this is my office away from home. Great
                  WiFi, amazing coffee, and the Avocado Toast keeps me going all
                  afternoon. The delivery service is also surprisingly fast."
                </p>
                <div className="testimonial-author">
                  <div className="testimonial-avatar">JP</div>
                  <div>
                    <h4>Jessica Patel</h4>
                    <span>Regular since 2021</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
      <section id="contact" className="section-padding bg-cream">
        <div className="container">
          <div
            className="text-center mb-5"
            data-aos="fade-up"
            data-aos-duration="600"
          >
            <p className="section-label">Get In Touch</p>
            <h2 className="section-title">Visit Us or Say Hello</h2>
          </div>
          <div className="row g-5">
            <div
              className="col-lg-5"
              data-aos="fade-right"
              data-aos-duration="800"
            >
              <div className="contact-info">
                <div className="contact-info-item">
                  <div className="contact-icon">
                    <i className="fa-solid fa-location-dot"></i>
                  </div>
                  <div>
                    <h4>Address</h4>
                    <p>
                      127 Roast Avenue, Suite 4<br />
                      Portland, OR 97201
                    </p>
                  </div>
                </div>
                <div className="contact-info-item">
                  <div className="contact-icon">
                    <i className="fa-solid fa-clock"></i>
                  </div>
                  <div>
                    <h4>Hours</h4>
                    <p>
                      Monday - Friday: 6:00 AM - 9:00 PM
                      <br />
                      Saturday - Sunday: 7:00 AM - 10:00 PM
                      <br />
                      Holidays: 8:00 AM - 6:00 PM
                    </p>
                  </div>
                </div>
                <div className="contact-info-item">
                  <div className="contact-icon">
                    <i className="fa-solid fa-phone"></i>
                  </div>
                  <div>
                    <h4>Phone</h4>
                    <p>(503) 555-0147</p>
                  </div>
                </div>
                <div className="contact-info-item">
                  <div className="contact-icon">
                    <i className="fa-solid fa-user"></i>
                  </div>
                  <div>
                    <h4>Contact</h4>
                    <p>Tayyaba</p>
                  </div>
                </div>
              </div>
            </div>
            <div className="col-lg-7">
              <div className="contact-map-wrapper">
                <img
                  src="/brew.jpg"
                  alt="Freshly brewed coffee"
                  className="visit"
                />{" "}
                <div className="map-overlay-card">
                  <h4>
                    <i className="fa-solid fa-mug-hot gold"></i> The Coffeeist
                  </h4>
                  <p>127 Roast Avenue, Portland, OR</p>
                  <a
                    href="https://maps.google.com/?q=127+Roast+Avenue+Portland+OR"
                    target="_blank"
                    rel="noopener"
                    className="btn btn-gold btn-sm"
                  >
                    <i className="fa-solid fa-directions"></i> Get Directions
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
      <SiteFooter home />
      <Cart shop={shop} />
      {down && (
        <a className="scroll-top visible" href="#hero" aria-label="Back to top">
          <i className="fa-solid fa-arrow-up" />
        </a>
      )}
    </>
  );
}
