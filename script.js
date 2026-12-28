const startButton = document.getElementById("start-exploration");
const home = document.getElementById("home");
const exploration = document.getElementById("exploration");
const backButton = document.getElementById("back-button");

startButton.addEventListener("click", function(event) {
    event.preventDefault();

    home.hidden = true;
    exploration.hidden = false;

    window.scrollTo(0, 0);
});

const starfield = document.getElementById("starfield");

function createStars(count) {
    for (let i = 0; i < count; i++) {

        const star = document.createElement("div");

        star.className = "star";

        const size = Math.random() * 2 + 0.5;

        star.style.width = size + "px";
        star.style.height = size + "px";

        star.style.left = Math.random() * 100 + "%";
        star.style.top = Math.random() * 100 + "%";

        star.style.animationDuration =
            2 + Math.random() * 5 + "s";

        star.style.animationDelay =
            -Math.random() * 5 + "s";

        starfield.appendChild(star);
    }
}

createStars(100);