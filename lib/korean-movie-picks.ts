export type KoreanMoviePick = {
  slug:string;
  title:string;
  koreanTitle:string;
  synopsis:string;
  year:number;
  runtimeMinutes:number;
  genres:string[];
  posterUrl:string;
  backdropUrl:string;
};

// A starter selection of acclaimed Korean cinema, spanning popular, genre, and
// director-led films. TMDb hosts the supplied poster artwork.
export const koreanMoviePicks:KoreanMoviePick[] = [
  {
    slug:"parasite",title:"Parasite",koreanTitle:"기생충",
    synopsis:"An unemployed family finds its way into the lives of a wealthy household, setting off a chain of clever, uneasy turns. Bong Joon-ho’s genre-blending story explores class, ambition, and the distance between two homes.",
    year:2019,runtimeMinutes:132,genres:["Drama","Thriller","Comedy"],posterUrl:"/korean-movies/parasite-poster.svg",backdropUrl:"/korean-movies/parasite-backdrop.svg",
  },
  {
    slug:"oldboy",title:"Oldboy",koreanTitle:"올드보이",
    synopsis:"After being held captive for fifteen years without explanation, Oh Dae-su is suddenly released and begins searching for the truth behind his imprisonment. Park Chan-wook’s dark revenge thriller is known for its bold style and intricate mystery.",
    year:2003,runtimeMinutes:120,genres:["Thriller","Mystery","Action"],posterUrl:"/korean-movies/oldboy-poster.svg",backdropUrl:"/korean-movies/oldboy-backdrop.svg",
  },
  {
    slug:"memories-of-murder",title:"Memories of Murder",koreanTitle:"살인의 추억",
    synopsis:"In a rural town in the late 1980s, two detectives with very different methods investigate a series of murders. Bong Joon-ho builds a tense, darkly observant crime drama from a case that unsettles the whole community.",
    year:2003,runtimeMinutes:132,genres:["Crime","Drama","Thriller"],posterUrl:"/korean-movies/memories-of-murder-poster.svg",backdropUrl:"/korean-movies/memories-of-murder-backdrop.svg",
  },
  {
    slug:"the-handmaiden",title:"The Handmaiden",koreanTitle:"아가씨",
    synopsis:"In 1930s Korea, a young pickpocket is hired to work as a handmaiden to a wealthy heiress as part of a carefully planned scheme. Park Chan-wook’s layered period thriller turns on shifting loyalties, secrets, and unexpected affection.",
    year:2016,runtimeMinutes:145,genres:["Drama","Romance","Thriller"],posterUrl:"/korean-movies/the-handmaiden-poster.svg",backdropUrl:"/korean-movies/the-handmaiden-backdrop.svg",
  },
  {
    slug:"burning",title:"Burning",koreanTitle:"버닝",
    synopsis:"A young delivery worker reconnects with a former neighbor, who later returns from a trip with a mysterious new friend. Lee Chang-dong’s slow-burning drama leaves small clues in a story about longing, class, and uncertainty.",
    year:2018,runtimeMinutes:148,genres:["Drama","Mystery","Thriller"],posterUrl:"/korean-movies/burning-poster.svg",backdropUrl:"/korean-movies/burning-backdrop.svg",
  },
  {
    slug:"train-to-busan",title:"Train to Busan",koreanTitle:"부산행",
    synopsis:"A father and daughter board a train as a sudden outbreak spreads across South Korea. With danger moving through every carriage, strangers must decide how far they will go to protect one another.",
    year:2016,runtimeMinutes:118,genres:["Action","Horror","Thriller"],posterUrl:"/korean-movies/train-to-busan-poster.svg",backdropUrl:"/korean-movies/train-to-busan-backdrop.svg",
  },
  {
    slug:"the-wailing",title:"The Wailing",koreanTitle:"곡성",
    synopsis:"A mysterious stranger arrives in a quiet village, followed by a strange illness and a series of violent events. A local police officer searches for answers as fear closes in on his family.",
    year:2016,runtimeMinutes:156,genres:["Horror","Mystery","Drama"],posterUrl:"/korean-movies/the-wailing-poster.svg",backdropUrl:"/korean-movies/the-wailing-backdrop.svg",
  },
  {
    slug:"a-taxi-driver",title:"A Taxi Driver",koreanTitle:"택시운전사",
    synopsis:"A Seoul taxi driver takes a foreign journalist to Gwangju, hoping for an easy fare. Their journey brings them into the middle of a pivotal moment in modern Korean history and changes both men.",
    year:2017,runtimeMinutes:138,genres:["Drama","History"],posterUrl:"/korean-movies/a-taxi-driver-poster.svg",backdropUrl:"/korean-movies/a-taxi-driver-backdrop.svg",
  },
  {
    slug:"decision-to-leave",title:"Decision to Leave",koreanTitle:"헤어질 결심",
    synopsis:"A detective investigating a man’s death on a mountain becomes increasingly drawn to the victim’s enigmatic widow. Park Chan-wook’s romantic mystery plays with suspicion, restraint, and the meanings hidden in small gestures.",
    year:2022,runtimeMinutes:138,genres:["Mystery","Romance","Drama"],posterUrl:"/korean-movies/decision-to-leave-poster.svg",backdropUrl:"/korean-movies/decision-to-leave-backdrop.svg",
  },
  {
    slug:"a-tale-of-two-sisters",title:"A Tale of Two Sisters",koreanTitle:"장화, 홍련",
    synopsis:"After returning home from a stay in a hospital, two sisters try to settle back into family life. Their uneasy household and the strange events around them unfold into a richly atmospheric psychological horror story.",
    year:2003,runtimeMinutes:115,genres:["Horror","Mystery","Drama"],posterUrl:"/korean-movies/a-tale-of-two-sisters-poster.svg",backdropUrl:"/korean-movies/a-tale-of-two-sisters-backdrop.svg",
  },
];
