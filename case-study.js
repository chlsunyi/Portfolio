
document.addEventListener("DOMContentLoaded", () => {

  const study = document.querySelector(".case-study");
  if (!study) return;

  const overview = study.querySelector(".case-overview");
  if (!overview) return;

  const headings = study.querySelectorAll(".case-chapter h2");

  document.documentElement.classList.add("has-case-toc");

  const sections = [];


  /* 01. Generate section IDs */

  function createId(text) {

    const base = text.toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "section";

    let id = base;
    let count = 2;

    while (document.getElementById(id)) {
      id = base + "-" + count;
      count++;
    }

    return id;

  }


  /* 02. Collect sections */

  if (!overview.id) {
    overview.id = createId("overview");
  }

  sections.push({
    element: overview,
    label: "Overview",
    id: overview.id
  });

  headings.forEach(heading => {

    if (heading.hasAttribute("data-toc-skip")) return;

    const label = heading.dataset.toc ||
                  heading.textContent.trim();

    if (!heading.id) {
      heading.id = createId(label);
    }

    sections.push({
      element: heading,
      label: label,
      id: heading.id
    });

  });


  /* 03. Create navigation */

  const nav = document.createElement("nav");

  nav.className = "case-toc is-collapsed";
  nav.setAttribute("aria-label", "On this page");

  nav.innerHTML = `
    <p class="toc-title">On this page</p>

    <button class="toc-toggle"
            type="button"
            aria-expanded="false"
            aria-controls="case-toc-list">
      <span>On this page</span>
      <span class="toc-chevron" aria-hidden="true">+</span>
    </button>

    <ul class="toc-list" id="case-toc-list"></ul>
  `;

  const list = nav.querySelector(".toc-list");

  sections.forEach(section => {

    const item = document.createElement("li");
    const link = document.createElement("a");

    link.href = "#" + section.id;
    link.textContent = section.label;

    item.appendChild(link);
    list.appendChild(item);

    section.link = link;

  });

  overview.insertAdjacentElement("afterend", nav);


  /* 04. Mobile toggle */

  const toggle = nav.querySelector(".toc-toggle");
  const chevron = nav.querySelector(".toc-chevron");

  function setExpanded(expanded) {

    nav.classList.toggle("is-collapsed", !expanded);

    toggle.setAttribute(
      "aria-expanded",
      String(expanded)
    );

    chevron.textContent = expanded ? "−" : "+";

  }

  toggle.addEventListener("click", () => {

    setExpanded(
      nav.classList.contains("is-collapsed")
    );

  });

  sections.forEach(section => {

    section.link.addEventListener("click", () => {
      setExpanded(false);
    });

  });


  /* 05. Scrollspy */

  function updateActiveSection() {

    let current = sections[0];

    sections.forEach(section => {

      const position =
        section.element.getBoundingClientRect().top;

      if (position <= 140) {
        current = section;
      }

    });

    if (
      window.scrollY + window.innerHeight >=
      document.documentElement.scrollHeight - 5
    ) {
      current = sections[sections.length - 1];
    }

    sections.forEach(section => {

      const active = section === current;

      section.link.classList.toggle(
        "is-active",
        active
      );

      if (active) {
        section.link.setAttribute(
          "aria-current",
          "location"
        );
      } else {
        section.link.removeAttribute(
          "aria-current"
        );
      }

    });

  }

  let ticking = false;

  window.addEventListener("scroll", () => {

    if (!ticking) {

      window.requestAnimationFrame(() => {

        updateActiveSection();
        ticking = false;

      });

      ticking = true;

    }

  }, { passive: true });

  window.addEventListener(
    "resize",
    updateActiveSection
  );

  updateActiveSection();

});
