// Liste des questions.
//
// Pour chaque question :
// - reponses contient les textes des boutons ;
// - bonneReponse indique la position de la bonne réponse :
//   0 = première réponse, 1 = deuxième, 2 = troisième ;
// - mot est le mot révélé lorsque la réponse est correcte.
const questions = [
  {
    question: "Quel mot de passe est le plus difficile à deviner ?",
    reponses: [
      "azerty123",
      "motdepasse",
      "Camion!Nuage7Citron"
    ],
    bonneReponse: 2,
    mot: "Si"
  },
  {
    question: "Que faire face à un e-mail qui demande ton mot de passe ?",
    reponses: [
      "Envoyer immédiatement le mot de passe",
      "Partager l'e-mail avec tous ses contacts",
      "Ne pas répondre et vérifier par un canal officiel"
    ],
    bonneReponse: 2,
    mot: "vous"
  },
  {
    question: "À quoi sert l'authentification à deux facteurs ?",
    reponses: [
      "À ajouter une étape de vérification",
      "À accélérer Internet",
      "À rendre le mot de passe public"
    ],
    bonneReponse: 0,
    mot: "aimez"
  },
  {
    question: "Que faire avec une pièce jointe inattendue ?",
    reponses: [
      "L'ouvrir immédiatement",
      "Vérifier l'expéditeur avant de l'ouvrir",
      "La transférer à tous ses amis"
    ],
    bonneReponse: 1,
    mot: "KPS"
  },
  {
    question: "Pourquoi installer les mises à jour de sécurité ?",
    reponses: [
      "Elles corrigent parfois des failles",
      "Elles suppriment tous les risques",
      "Elles servent uniquement à changer le fond d'écran"
    ],
    bonneReponse: 0,
    mot: "participez"
  },
  {
    question: "Pourquoi faire une sauvegarde de ses fichiers ?",
    reponses: [
      "Pour les rendre publics",
      "Pour ne plus avoir besoin de mot de passe",
      "Pour pouvoir les récupérer en cas de problème"
    ],
    bonneReponse: 2,
    mot: "à la"
  },
  {
    question: "Que faire si quelqu'un te demande ton code de connexion par téléphone ?",
    reponses: [
      "Le donner si la personne semble pressée",
      "Ne pas le communiquer",
      "Le publier sur Internet"
    ],
    bonneReponse: 1,
    mot: "nuit"
  },
  {
    question: "Quel signe peut indiquer une tentative d'hameçonnage ?",
    reponses: [
      "Un message qui demande d'agir immédiatement",
      "Un message sans lien ni demande",
      "Un document que tu as créé toi-même"
    ],
    bonneReponse: 0,
    mot: "de"
  },
  {
    question: "Avant de saisir ton mot de passe sur un site, que faut-il vérifier ?",
    reponses: [
      "Uniquement la couleur du site",
      "Que l'adresse correspond bien au site officiel",
      "Que le site contient beaucoup d'images"
    ],
    bonneReponse: 1,
    mot: "l'info!"
  }
];

// Récupération des éléments présents dans le fichier HTML.
const questionnaire = document.getElementById("questionnaire");
const progression = document.getElementById("progression");
const formulairePhrase = document.getElementById("formulaire-phrase");
const reponsePhrase = document.getElementById("reponse-phrase");
const resultatPhrase = document.getElementById("resultat-phrase");
const boutonRecommencer = document.getElementById("recommencer");
const pointsCompte = document.getElementById("points-compte");
const conteneurPrincipal = document.querySelector("main.conteneur");

// Tableau qui mémorise les questions réussies.
let reussies = [];
let totalPoints = 0;

async function appelerApi(url, options = {}) {
  const response = await fetch(url, options);
  const texte = await response.text();
  let resultat;
  try { resultat = JSON.parse(texte); }
  catch { throw new Error("Réponse invalide du serveur."); }
  if (!response.ok) {
    const erreur = new Error(resultat.error || "Une erreur est survenue.");
    erreur.status = response.status;
    throw erreur;
  }
  return resultat;
}

// Met à jour le nombre de questions résolues.
function afficherProgression() {
  const nombreReussies = reussies.filter(Boolean).length;

  progression.textContent =
    `Questions résolues : ${nombreReussies} / ${questions.length}`;
  pointsCompte.textContent = `Total du compte : ${totalPoints} points`;
}

function verifierFin() {
  if (reussies.every(Boolean)) {
    formulairePhrase.hidden = false;
  }
}

// Crée les questions et leurs boutons.
function afficherQuestions(indicesResolues = []) {
  // Efface les anciennes questions si on recommence.
  questionnaire.innerHTML = "";

  // Remet toutes les questions à "non résolue".
  reussies = questions.map((_, index) => indicesResolues.includes(index));

  formulairePhrase.hidden = true;
  formulairePhrase.reset();
  resultatPhrase.textContent = "";
  resultatPhrase.className = "";

  afficherProgression();

  questions.forEach((question, indexQuestion) => {
    // Création du bloc de la question.
    const bloc = document.createElement("section");
    bloc.className = "question";

    const titre = document.createElement("h2");
    titre.textContent = `Question ${indexQuestion + 1}`;

    const texteQuestion = document.createElement("p");
    texteQuestion.textContent = question.question;

    // Zone qui contiendra les boutons de réponse.
    const zoneReponses = document.createElement("div");
    zoneReponses.className = "reponses";

    // Message affiché après un clic.
    const message = document.createElement("p");
    message.className = "message";
    message.setAttribute("aria-live", "polite");
    // Création d'un bouton pour chaque réponse.
    question.reponses.forEach((reponse, indexReponse) => {
      const bouton = document.createElement("button");

      bouton.type = "button";
      bouton.className = "bouton-futuriste bouton-bleu";
      bouton.textContent = reponse;
      bouton.addEventListener("click", async () => {
        zoneReponses.querySelectorAll("button").forEach((b) => { b.disabled = true; });
        try {
          const resultat = await appelerApi("/api/games/questionnaire/answer", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ questionIndex: indexQuestion, answerIndex: indexReponse })
          });
          totalPoints = resultat.points;
          if (resultat.correct) {
            // Bonne réponse.
            reussies[indexQuestion] = true;
            message.className = "message succes";
            const gain = resultat.awardedPoints > 0 ? ` +${resultat.awardedPoints} points.` : "";
            message.textContent = `Bonne réponse ! Mot découvert : ${question.mot}.${gain}`;

            // Désactive les boutons de cette question.
            zoneReponses.querySelectorAll("button").forEach((b) => {
              b.disabled = true;
            });

            afficherProgression();
            verifierFin();
          }
          else {
          // Mauvaise réponse : le joueur peut réessayer.
            message.className = "message erreur";
            message.textContent = "Mauvaise réponse, essaie encore !";
            zoneReponses.querySelectorAll("button").forEach((b) => { b.disabled = false; });
          }
          afficherProgression();
        } catch (erreur) {
          if (erreur.status === 401) {
            window.location.replace("./connexion.html?next=questionnaire.html");
            return;
          }
          message.className = "message erreur";
          message.textContent = erreur.message;
          zoneReponses.querySelectorAll("button").forEach((b) => { b.disabled = false; });
        }
      });

      zoneReponses.appendChild(bouton);
    });

    // Ajoute les éléments dans le bloc, puis le bloc dans la page.
    bloc.appendChild(titre);
    bloc.appendChild(texteQuestion);
    bloc.appendChild(zoneReponses);
    bloc.appendChild(message);

    if (reussies[indexQuestion]) {
      zoneReponses.querySelectorAll("button").forEach((b) => { b.disabled = true; });
      message.className = "message succes";
      message.textContent = `Déjà réussie — mot découvert : ${question.mot}`;
    }

    questionnaire.appendChild(bloc);
  });

  verifierFin();
}

// Le bouton recommencer recrée le questionnaire.
boutonRecommencer.addEventListener("click", initialiserQuestionnaire);

async function initialiserQuestionnaire() {
  try {
    const progressionServeur = await appelerApi("/api/games/questionnaire");
    totalPoints = progressionServeur.points;
    afficherQuestions(progressionServeur.solved);
    conteneurPrincipal.hidden = false;
  } catch (erreur) {
    if (erreur.status === 401) {
      window.location.replace("./connexion.html?next=questionnaire.html");
      return;
    }
    conteneurPrincipal.hidden = false;
    questionnaire.innerHTML = `<p class="erreur">${erreur.message} Le jeu nécessite une connexion au serveur.</p>`;
    boutonRecommencer.disabled = true;
  }
}

// Vérifie le compte et charge sa progression avant d'afficher le jeu.
initialiserQuestionnaire();

formulairePhrase.addEventListener("submit", (evenement) => {
  // Empêche le formulaire de recharger la page.
  evenement.preventDefault();

  // Reconstruit la phrase à partir des mots des questions.
  const phraseAttendue = questions.map((question) => question.mot).join(" ");

  // Prépare une phrase pour la comparaison.
  function normaliser(texte) {
    return texte
      .trim()                    // Enlève les espaces au début et à la fin.
      .toLowerCase()             // Ignore les majuscules.
      .replace(/\s+/g, " ")      // Réduit les espaces multiples.
      .replace(/[’‘]/g, "'")     // Accepte les apostrophes typographiques.
      .replace(/[.!?]+$/, "");   // Ignore la ponctuation finale.
  }

  if (normaliser(reponsePhrase.value) === normaliser(phraseAttendue)) {
    resultatPhrase.textContent = "Bonne réponse ! Tu peux continuer.";
    resultatPhrase.className = "succes";
  } else {
    resultatPhrase.textContent = "Ce n'est pas la bonne phrase. Réessaie !";
    resultatPhrase.className = "erreur";
  }
});
