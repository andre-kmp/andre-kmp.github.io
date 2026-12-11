
const quotes = ["Depois de certa idade, você já não mais o  produto de como te criaram.",
"Muitas vezes encontramos o nosso destino na estrada que pegamos para fugir dele.",
"Seja bom tecnicamente, e se houver algo de brilhante em você, vai aparecer.",
"A mudança é difícil no começo, caótica no meio e gloriosa no fim.",
"Distrações vazias podem matar grandes sonhos.",
"Comparar-se com os outros destrói a autenticidade.",
"Considere tudo um experimento.",
"A consistência só se fortalece onde existem sistemas.",
"O aprimoramento contínuo vence a perfeição que nunca chega.",
"Procrastinar é uma forma de manifestar medo.",
"Não peça desculpas por ser quem você é.",
"Não tente criar e analisar ao mesmo tempo. São processos diferentes.",
"Eco > Ego.",
"Ou você aumenta o esforço, ou diminui o tamanho do sonho.",
"Elimine duas coisas: o medo de um futuro ruim e a memória de um passado ruim.",
"A empatia nunca é um pecado.",
"Empatia sem limites é autodestruição.",
"Mais rápido nem sempre é para frente, então não esqueça de descansar.",
"Foque no aprimoramento, não na perfeição.",
"Livre-se das regras que você mesmo inventou.",
"A dopamina vem da ação.",
"Todas as grandes coisas têm um início simples.",
"Divirta-se.",
"Eu sou > Eu fui.",
"É melhor parecer bobo do que ser violento.",
"Se ninguém quer mexer nisso, você também não deveria mexer.",
"Deixe as pessoas serem o que são.",
"A vida recompensa a ação, não a inteligência.",
"A maestria é maior status de todos.",
"Não priorize  o que não importa.",
"Tomada a decisão, todo o resto é ruído.",
"Só o amor e a morte mudam tudo.",
"A preparação sempre vence planejamento.",
"Progresso vence potencial.",
"Crescer de verdade é aprender a ser firme na incerteza.",
"Lembre-se de quando você desejava tudo o que tem hoje.",
"Guarde os pensamentos densos para os problemas densos.",
"Reduza a meta.",
"A simplicidade é o suprassumo da sofisticação.",
"Simplifique.",
"Se esforce, descanse, repita.",
"Comece devagar.",
"Participe da dádiva da criação.",
"O óbvio também precisa ser dito.",
"O tempo é o seu recurso mais precioso.",
"Troque o perfeito pelo bem feito.",
"Trate suas ideias com respeito.",
"Quando o pescador não pode ir ao mar, ele conserta as redes.",
"Preocupar-se é venerar o problema.",
"Você não vence os demônios com quem gosta de brincar.",
"A resistência que sua mente impõe para realizar qualquer coisa é diretamente proporcional ao esforço percebido. Por isso o otimismo é uma fonte de energia tão poderosa."
];


/*
const coin = document.getElementById("spinning");
spinning.classList.add("spin_active");

const frase = quotes[Math.floor(Math.random() * quotes.length)];
document.querySelector('.random_message').innerText = frase;
*/
const image = document.getElementById("spinning");
const img = image.querySelector("img");
const fraseEl = document.querySelector(".random_message");

let rotacao = 0;       // ângulo acumulado, para o giro sempre continuar no mesmo sentido
let girando = true;    // bloqueia cliques enquanto gira

function sortearFrase() {
    return quotes[Math.floor(Math.random() * quotes.length)];
}

function girarESortear() {
    girando = true;
    fraseEl.innerText = ". . .";
    rotacao += 720;
    image.style.transform = `rotate(${rotacao}deg)`;

    setTimeout(() => {
        fraseEl.innerText = sortearFrase();
        girando = false;
        // só agora a imagem passa a parecer clicável
        img.style.cursor = "pointer";
        img.tabIndex = 0;
        img.setAttribute("role", "button");
    }, 1800);
}

function aoClicar() {
    if (!girando) girarESortear();
}

img.addEventListener("click", aoClicar);
img.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        aoClicar();
    }
});

// primeira vez: fade in + giro + frase
setTimeout(() => {
    image.classList.add("fade_in");
    girarESortear();
}, 1000);
