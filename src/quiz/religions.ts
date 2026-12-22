// Countries where one branch is clearly the largest. Close calls are left out.
export const RELIGIONS: Record<string, string> = {
  "Catholic Christianity":
    "it es pt ie pl mt at lt hr sk lu sm va mc li ad mx br ar co pe ec py bo ve cr pa do ph tl",
  "Orthodox Christianity": "gr ru ua bg rs ro md ge am mk by me cy",
  "Protestant Christianity": "dk no is fi jm to tv ws mh",
  "Sunni Islam":
    "id pk bd tr eg sa ma dz tn ly jo sd so ml ne sn mr gm dj km mv my uz tm tj kg kw qa ae ps af gn bn",
  "Shia Islam": "ir iq az",
  Hinduism: "in np mu",
  Buddhism: "th kh mm la lk bt mn",
  Judaism: "il",
};

export const RELIGION_NAMES = Object.keys(RELIGIONS);

export const religionOf = (id: string) =>
  RELIGION_NAMES.filter((name) => RELIGIONS[name].split(" ").indexOf(id) >= 0)[0];
