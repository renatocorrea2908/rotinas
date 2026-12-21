/* Biblioteca própria de exercícios (semente: 30 de 60–80 previstos). dif: 1 leve, 3 pesado. */
const GRUPOS = { peito: 'Peito', costas: 'Costas', pernas: 'Pernas', ombros: 'Ombros', bracos: 'Braços', core: 'Abdômen', cardio: 'Cardio' };
const EXERCICIOS = [
  { id: 'flexao', n: 'Flexão de braço', g: 'peito', dif: 2, local: 'casa', d: 'Mãos na largura dos ombros, corpo reto, desça o peito até perto do chão.' },
  { id: 'flexao-joelho', n: 'Flexão com joelhos no chão', g: 'peito', dif: 1, local: 'casa', d: 'Igual à flexão, apoiando os joelhos. Bom para começar.' },
  { id: 'supino', n: 'Supino reto', g: 'peito', dif: 3, local: 'academia', d: 'Deitado no banco, desça a barra até o peito e empurre.' },
  { id: 'crucifixo', n: 'Crucifixo com halteres', g: 'peito', dif: 2, local: 'academia', d: 'Braços abertos com leve flexão, junte os halteres acima do peito.' },
  { id: 'remada-curvada', n: 'Remada curvada', g: 'costas', dif: 3, local: 'academia', d: 'Tronco inclinado, puxe a barra em direção ao umbigo.' },
  { id: 'puxada', n: 'Puxada na frente', g: 'costas', dif: 2, local: 'academia', d: 'Puxe a barra até a altura do queixo, cotovelos para baixo.' },
  { id: 'remada-elastico', n: 'Remada com elástico', g: 'costas', dif: 1, local: 'casa', d: 'Sentado, puxe o elástico até o peito.' },
  { id: 'agachamento', n: 'Agachamento livre', g: 'pernas', dif: 2, local: 'casa', d: 'Pés na largura dos ombros, desça como se fosse sentar e suba.' },
  { id: 'agachamento-barra', n: 'Agachamento com barra', g: 'pernas', dif: 3, local: 'academia', d: 'Barra nas costas, desça até as coxas ficarem paralelas ao chão.' },
  { id: 'avanco', n: 'Avanço', g: 'pernas', dif: 2, local: 'casa', d: 'Passo à frente, desça o joelho de trás e volte.' },
  { id: 'leg-press', n: 'Leg press', g: 'pernas', dif: 3, local: 'academia', d: 'Empurre a plataforma sem travar os joelhos.' },
  { id: 'ponte', n: 'Elevação de quadril', g: 'pernas', dif: 1, local: 'casa', d: 'Deitado, suba o quadril contraindo o glúteo.' },
  { id: 'panturrilha', n: 'Elevação de panturrilha', g: 'pernas', dif: 1, local: 'casa', d: 'Suba na ponta dos pés e desça devagar.' },
  { id: 'desenv', n: 'Desenvolvimento com halteres', g: 'ombros', dif: 2, local: 'academia', d: 'Empurre os halteres acima da cabeça.' },
  { id: 'elevacao-lateral', n: 'Elevação lateral', g: 'ombros', dif: 1, local: 'academia', d: 'Eleve os braços até a altura dos ombros.' },
  { id: 'rosca', n: 'Rosca direta', g: 'bracos', dif: 2, local: 'academia', d: 'Cotovelos junto ao corpo, suba a barra ou halteres.' },
  { id: 'triceps-banco', n: 'Tríceps no banco', g: 'bracos', dif: 2, local: 'casa', d: 'Mãos no banco atrás de você, desça e suba o corpo.' },
  { id: 'triceps-corda', n: 'Tríceps na polia', g: 'bracos', dif: 2, local: 'academia', d: 'Cotovelos fixos, estenda os braços para baixo.' },
  { id: 'prancha', n: 'Prancha', g: 'core', dif: 2, local: 'casa', d: 'Apoio nos antebraços, corpo reto. Cada série = 30 segundos.' },
  { id: 'abdominal', n: 'Abdominal', g: 'core', dif: 1, local: 'casa', d: 'Deitado, suba o tronco sem puxar o pescoço.' },
  { id: 'abdominal-infra', n: 'Elevação de pernas', g: 'core', dif: 2, local: 'casa', d: 'Deitado, suba as pernas esticadas e desça devagar.' },
  { id: 'bicicleta', n: 'Abdominal bicicleta', g: 'core', dif: 2, local: 'casa', d: 'Cotovelo em direção ao joelho oposto, alternando.' },
  { id: 'caminhada', n: 'Caminhada rápida (10 min)', g: 'cardio', dif: 1, local: 'casa', d: 'Cada série = 10 minutos em passo firme.' },
  { id: 'corrida', n: 'Corrida leve (10 min)', g: 'cardio', dif: 2, local: 'casa', d: 'Cada série = 10 minutos em ritmo que permita conversar.' },
  { id: 'polichinelo', n: 'Polichinelo', g: 'cardio', dif: 1, local: 'casa', d: 'Cada série = 30 saltos.' },
  { id: 'burpee', n: 'Burpee', g: 'cardio', dif: 3, local: 'casa', d: 'Agache, prancha, volte e salte. Cada série = 10 repetições.' },
  { id: 'corda', n: 'Pular corda', g: 'cardio', dif: 2, local: 'casa', d: 'Cada série = 1 minuto.' },
  { id: 'bike', n: 'Bicicleta ergométrica (10 min)', g: 'cardio', dif: 1, local: 'academia', d: 'Cada série = 10 minutos.' },
  { id: 'esteira', n: 'Esteira (10 min)', g: 'cardio', dif: 1, local: 'academia', d: 'Cada série = 10 minutos.' },
  { id: 'levantamento-terra', n: 'Levantamento terra', g: 'costas', dif: 3, local: 'academia', d: 'Costas retas, levante a barra do chão até ficar em pé.' }
];
/* Corpos de partida (provisório: silhuetas; trocadas por imagens de IA realista, marcadas como ilustrativas). */
const CORPOS = [
  { id: 'a1', n: 'Mais leve', r: .8, f: .3 }, { id: 'a2', n: 'Médio', r: 1, f: .35 }, { id: 'a3', n: 'Robusto', r: 1.25, f: .3 }, { id: 'a4', n: 'Atlético', r: 1, f: .6 },
  { id: 'b1', n: 'Mais leve', r: .8, f: .3, p: 'b' }, { id: 'b2', n: 'Médio', r: 1, f: .35, p: 'b' }, { id: 'b3', n: 'Robusta', r: 1.25, f: .3, p: 'b' }, { id: 'b4', n: 'Atlética', r: 1, f: .6, p: 'b' }
];
const ESTAGIOS = ['Iniciante', 'Ativo', 'Constante', 'Forte', 'Definido', 'Atleta', 'Elite', 'Lenda'];
/* Treinos prontos por local (o professor, na Fase 2, passa a montar os seus). */
const TREINOS = {
  casa: [['flexao-joelho', 3], ['agachamento', 3], ['avanco', 3], ['ponte', 3], ['prancha', 3], ['polichinelo', 2]],
  academia: [['supino', 3], ['puxada', 3], ['leg-press', 3], ['desenv', 3], ['rosca', 2], ['triceps-corda', 2], ['abdominal', 3]]
};
if (typeof module !== 'undefined') module.exports = { GRUPOS, EXERCICIOS, CORPOS, ESTAGIOS, TREINOS };
