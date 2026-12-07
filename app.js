(() => {
  "use strict";

  // Change the game title or add entries to the lore and development update arrays.
  // Each entry has a title and a body array with one string per paragraph.
  // Shape: { title: "…", body: ["…", "…"] }
  const site = {
    title: "Game Title",
    regions: [],
    characters: [],
    stories: [],
    updates: [],
  };

  // Builds and manages the archive entries rendered into the page.
  class SiteArchive {
    #entries = new Map();
    #template = document.querySelector("#entry-template");

    constructor(content) {
      // Apply the site title and populate each archive category.
      document.title = `${content.title} | Official Site`;
      document.querySelector('meta[name="description"]').content = `${content.title} is an open-world fantasy RPG in development.`;
      document.querySelectorAll("[data-game-title]").forEach((element) => {
        element.textContent = content.title;
      });

      for (const section of document.querySelectorAll("[data-entry-source]")) {
        const source = section.dataset.entrySource;
        const category = section.querySelector("h3").textContent;
        const isLore = section.closest("#archive") !== null;
        const entries = content[source].map((entry, index) => {
          const record = { ...entry, category, isLore, id: `${source}-${index}` };
          this.#entries.set(record.id, record);
          return record;
        });

        section.querySelector(".empty-state").hidden = entries.length > 0;
        this.renderList(section.querySelector(".entry-list"), entries);
      }
    }

    get(id) {
      return this.#entries.get(id);
    }

    // Return lore entries that match every search term.
    search(query) {
      const terms = query.toLowerCase().trim().split(/\s+/);
      return [...this.#entries.values()].filter((entry) => {
        if (!entry.isLore) return false;
        const text = [entry.title, entry.category, ...entry.body].join(" ").toLowerCase();
        return terms.every((term) => text.includes(term));
      });
    }

    renderList(list, entries, showCategory = false) {
      // Clone the entry template and fill it with entry data.
      const items = entries.map((entry) => {
        const item = this.#template.content.firstElementChild.cloneNode(true);
        item.querySelector("button").dataset.entry = entry.id;
        item.querySelector(".entry-title").textContent = entry.title;

        if (showCategory) {
          const meta = item.querySelector(".entry-meta");
          meta.textContent = entry.category;
          meta.hidden = false;
        }

        return item;
      });

      list.replaceChildren(...items);
      list.hidden = items.length === 0;
    }
  }

  // Controls the entry reader and lore search interface.
  class EntryDialog {
    #archive;
    #dialog = document.querySelector("#lore-dialog");
    #heading = document.querySelector("#dialog-title");
    #searchView = document.querySelector("#search-view");
    #entryView = document.querySelector("#entry-view");
    #input = document.querySelector("#lore-query");
    #status = document.querySelector("#search-status");
    #results = document.querySelector("#search-results");
    #returnFocus;

    constructor(archive) {
      // Wire the search trigger and archive click handlers.
      this.#archive = archive;
      const searchTrigger = document.querySelector("#open-search");
      searchTrigger.addEventListener("click", () => this.#showSearch(searchTrigger));
      searchTrigger.hidden = false;

      this.#input.addEventListener("input", () => this.#updateResults());
      this.#input.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && !event.isComposing) {
          event.preventDefault();
          this.#dialog.close();
        }
      });
      this.#dialog.addEventListener("close", () => this.#returnFocus?.focus());

      const entryLists = document.querySelectorAll("[data-entry-source] .entry-list, #search-results");
      for (const container of entryLists) {
        container.addEventListener("click", (event) => {
          const button = event.target.closest("button[data-entry]");
          if (button) this.#showEntry(this.#archive.get(button.dataset.entry), button);
        });
      }
    }

    #open(trigger) {
      // Open the dialog once and remember the element that opened it.
      if (this.#dialog.open) return;
      this.#returnFocus = trigger;
      this.#dialog.showModal();
    }

    #showSearch(trigger) {
      // Switch the dialog to search mode.
      this.#heading.textContent = "Search lore";
      this.#entryView.hidden = true;
      this.#searchView.hidden = false;
      this.#input.value = "";
      this.#updateResults();
      this.#open(trigger);
      this.#input.focus();
    }

    #updateResults() {
      // Search the archive and update the result status.
      const query = this.#input.value.trim();
      const entries = this.#archive.search(query);
      this.#archive.renderList(this.#results, entries, true);

      if (entries.length > 0) {
        this.#status.textContent = `${entries.length} ${entries.length === 1 ? "result" : "results"}`;
      } else {
        this.#status.textContent = query ? "No matching entries." : "No entries published yet.";
      }
    }

    #showEntry(entry, trigger) {
      // Switch the dialog to entry detail mode.
      this.#heading.textContent = entry.title;
      document.querySelector("#entry-category").textContent = entry.category;
      const paragraphs = entry.body.map((text) => {
        const paragraph = document.createElement("p");
        paragraph.textContent = text;
        return paragraph;
      });
      document.querySelector("#entry-body").replaceChildren(...paragraphs);
      this.#searchView.hidden = true;
      this.#entryView.hidden = false;
      this.#open(trigger);
      this.#heading.tabIndex = -1;
      this.#heading.focus();
    }
  }

  // Initialize the archive and dialog.
  new EntryDialog(new SiteArchive(site));
})();
