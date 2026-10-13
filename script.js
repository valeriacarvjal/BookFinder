
const form = document.getElementById("search-form");
const input = document.getElementById("search-input");
const message = document.getElementById("message");
const results = document.getElementById("results");

const favoritesList = document.getElementById("favorites-list");
const favoritesMessage = document.getElementById("favorites-message");

const bookDialog = document.getElementById("book-dialog");
const bookDetails = document.getElementById("book-details");
const closeDialog = document.getElementById("close-dialog");

let favorites = [];
let currentBooks = [];

// Recuperar los favoritos guardados
try {
    const savedFavorites = JSON.parse(
        localStorage.getItem("bookfinder-favorites") || "[]"
    );

    favorites = Array.isArray(savedFavorites) ? savedFavorites : [];
} catch (error) {
    favorites = [];
}

// Identificar cada libro
function getBookKey(book) {
    return book.key || (
        (book.title || "") + "-" +
        (book.author_name || []).join(", ")
    );
}

// Comprobar si un libro ya es favorito
function isFavorite(book) {
    return favorites.some(function (favorite) {
        return getBookKey(favorite) === getBookKey(book);
    });
}

// Guardar los favoritos en el navegador
function saveFavorites() {
    try {
        localStorage.setItem(
            "bookfinder-favorites",
            JSON.stringify(favorites)
        );
    } catch (error) {
        console.error("No se pudieron guardar los favoritos.", error);
    }
}

// Crear la portada de un libro
function createCover(book) {
    if (book.cover_i) {
        const cover = document.createElement("img");

        cover.className = "book-cover";
        cover.alt = "Portada de " + (book.title || "libro");
        cover.src =
            "https://covers.openlibrary.org/b/id/" +
            book.cover_i +
            "-M.jpg";

        cover.onerror = function () {
            const placeholder = document.createElement("div");
            placeholder.className = "book-cover no-cover";
            placeholder.textContent = "📚 Portada no disponible";
            cover.replaceWith(placeholder);
        };

        return cover;
    }

    const placeholder = document.createElement("div");
    placeholder.className = "book-cover no-cover";
    placeholder.textContent = "📚 Portada no disponible";

    return placeholder;
}

// Crear una tarjeta de libro
function createBookCard(book, inFavorites) {
    const card = document.createElement("article");

    card.className = "book-card";
    
card.tabIndex = 0;
card.setAttribute("role", "button");
card.setAttribute(
    "aria-label",
    "Ver detalles de " + (book.title || "este libro")
);

card.addEventListener("click", function (event) {
    if (event.target.closest(".favorite-button")) {
        return;
    }

    showBookDetails(book);
});

card.addEventListener("keydown", function (event) {
    if (
        (event.key === "Enter" || event.key === " ") &&
        event.target === card
    ) {
        event.preventDefault();
        showBookDetails(book);
    }
});

    if (inFavorites) {
        card.classList.add("favorite-card");
    }

    const cover = createCover(book);

    const info = document.createElement("div");
    info.className = "book-info";

    const title = document.createElement("h3");
    title.textContent = book.title || "Título desconocido";

    const author = document.createElement("p");
    author.textContent = book.author_name
        ? book.author_name.slice(0, 2).join(", ")
        : "Autor desconocido";

    const year = document.createElement("p");
    year.textContent = book.first_publish_year
        ? "Primera publicación: " + book.first_publish_year
        : "Año no disponible";

    info.append(title, author, year);

    const button = document.createElement("button");
    button.className = "favorite-button";
    button.type = "button";

    function updateButton() {
        const saved = isFavorite(book);

        button.textContent = saved ? "♥" : "♡";
        button.setAttribute(
            "aria-label",
            saved ? "Quitar de favoritos" : "Añadir a favoritos"
        );
        button.setAttribute("aria-pressed", String(saved));
    }

    button.addEventListener("click", function () {
        const key = getBookKey(book);

        if (isFavorite(book)) {
            favorites = favorites.filter(function (favorite) {
                return getBookKey(favorite) !== key;
            });
        } else {
            favorites.push({
                key: book.key,
                title: book.title,
                author_name: book.author_name || [],
                first_publish_year: book.first_publish_year,
                cover_i: book.cover_i
            });
        }

        saveFavorites();
        renderFavorites();
        renderSearchResults();
    });

    updateButton();

    card.append(cover, info, button);

    return card;
}

// Mostrar los resultados de búsqueda
function renderSearchResults() {
    results.innerHTML = "";

    currentBooks.forEach(function (book) {
        results.appendChild(createBookCard(book, false));
    });
}

// Mostrar los libros favoritos
function renderFavorites() {
    favoritesList.innerHTML = "";

    favorites.forEach(function (book) {
        favoritesList.appendChild(createBookCard(book, true));
    });

    if (favorites.length === 0) {
        favoritesMessage.textContent =
            "Todavía no tienes favoritos. ¡Explora libros y guarda los que te gusten!";
    } else if (favorites.length === 1) {
        favoritesMessage.textContent =
            "Tienes 1 libro guardado en tu colección.";
    } else {
        favoritesMessage.textContent =
            "Tienes " + favorites.length +
            " libros guardados en tu colección.";
    }
}

// Buscar libros en Open Library
form.addEventListener("submit", async function (event) {
    event.preventDefault();

    const search = input.value.trim();

    if (search === "") {
        message.textContent = "Escribe un libro o un autor.";
        return;
    }

    message.textContent = "Buscando...";
    currentBooks = [];
    renderSearchResults();

    try {
        const url =
            "https://openlibrary.org/search.json?q=" +
            encodeURIComponent(search) +
            "&fields=key,title,author_name,first_publish_year,cover_i&limit=12";

        const response = await fetch(url);

        if (!response.ok) {
            throw new Error("Error al conectar con Open Library");
        }

        const data = await response.json();
        currentBooks = data.docs || [];

        if (currentBooks.length === 0) {
            message.textContent =
                "No encontramos libros con esa búsqueda.";
            return;
        }

        message.textContent =
            "Encontramos " + currentBooks.length + " libros.";

        renderSearchResults();

    } catch (error) {
        message.textContent =
            "No se pudo conectar. Comprueba tu conexión a Internet.";
        console.error(error);
    }
});

// Cargar los favoritos al abrir la página
renderFavorites();

async function showBookDetails(book) {
    bookDetails.innerHTML = "<p>Cargando información del libro...</p>";
    bookDialog.showModal();

    try {
        if (!book.key) {
            throw new Error("No se encontró el identificador del libro.");
        }

        const response = await fetch(
            "https://openlibrary.org" + book.key + ".json"
        );

        if (!response.ok) {
            throw new Error("No se pudieron cargar los detalles.");
        }

        const details = await response.json();

        bookDetails.innerHTML = "";

        const cover = createCover(book);
        cover.classList.add("detail-cover");

        const info = document.createElement("div");
        info.className = "detail-info";

        const title = document.createElement("h2");
        title.textContent = book.title || "Título desconocido";

        const author = document.createElement("p");
        author.className = "detail-author";
        author.textContent = book.author_name
            ? "Por " + book.author_name.join(", ")
            : "Autor desconocido";

        const year = document.createElement("p");
        year.className = "detail-author";
        year.textContent = book.first_publish_year
            ? "Primera publicación: " + book.first_publish_year
            : "Año de publicación no disponible";

        const descriptionLabel = document.createElement("p");
        descriptionLabel.className = "detail-label";
        descriptionLabel.textContent = "Sobre este libro";

        const description = document.createElement("p");
        description.className = "detail-description";

        let descriptionText = details.description;

        if (descriptionText && typeof descriptionText === "object") {
            descriptionText = descriptionText.value;
        }

        description.textContent =
            descriptionText || "No hay una descripción disponible para este libro.";

        info.append(title, author, year, descriptionLabel, description);
        bookDetails.append(cover, info);

    } catch (error) {
        bookDetails.innerHTML = "";
        const errorMessage = document.createElement("p");
        errorMessage.textContent =
            "No pudimos cargar toda la información. Inténtalo de nuevo.";
        bookDetails.appendChild(errorMessage);

        console.error(error);
    }
}

closeDialog.addEventListener("click", function () {
    bookDialog.close();
});