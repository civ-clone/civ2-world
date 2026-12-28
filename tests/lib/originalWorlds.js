"use strict";
// Worlds Civilization II's own generator makes: OpenCiv2's (richardpenman/civ2@49f26ec, `src/auto/map.cpp`) built on its
//  own and given these random seeds and settings, for `tests/generateWorld.test` to make again. Each map is a letter a
//  tile, as civ2-earth-generator's `EarthMap` has them, in lower case where there's a river, a line for each row.
Object.defineProperty(exports, "__esModule", { value: true });
exports.smallestWorld = exports.originalWorlds = void 0;
exports.originalWorlds = [
    [1, 40, 50, 0, 0, 0, 0, 0, 10277, 'c4b53867939292a8d306c7a1055ca5854ac618a1'],
    [2, 50, 80, 0, 0, 0, 0, 0, 12253, '1b146636686e5532b83b4e0810eafd929ff62af3'],
    [
        3,
        75,
        120,
        0,
        0,
        0,
        0,
        0,
        16057,
        '67325c5b082b6ab70d15699dd00b0b65b10e9fc9',
    ],
    [
        4,
        40,
        50,
        -1,
        -1,
        -1,
        -1,
        -1,
        10807,
        '0f4d4762844a220bdc763948287e8b6732f922a3',
    ],
    [5, 40, 50, 1, 1, 1, 1, 1, 13801, '83fb91ee38332b5c6b17795d186cc8c6a8d561b8'],
    [
        6,
        50,
        80,
        1,
        1,
        -1,
        1,
        -1,
        14033,
        '7338309b086aaf8c4c25133104639a100e8f3f10',
    ],
    [
        7,
        50,
        80,
        -1,
        -1,
        1,
        -1,
        1,
        14343,
        '606752a35671f7639b0b1c35fa8b68e441b0e43d',
    ],
    [
        8,
        75,
        120,
        1,
        0,
        1,
        0,
        -1,
        18777,
        '21ee530328170ad9e783cd44bce19a91f5b06ae8',
    ],
    [
        9,
        50,
        80,
        0,
        1,
        -1,
        1,
        0,
        12414,
        '75d9b16ebddb403fdfb08ce292a7c5a9e1a559fe',
    ],
    [
        10,
        20,
        50,
        0,
        0,
        0,
        0,
        0,
        15216,
        '33afaaf4fa65bae95ba534b1022b881f0436efb2',
    ],
    [
        11,
        50,
        20,
        1,
        -1,
        0,
        -1,
        0,
        16074,
        '15815b04baa03773be360b6c45ea55e622e9e006',
    ],
    [
        12,
        75,
        120,
        -1,
        1,
        -1,
        -1,
        1,
        18968,
        'e2af7fbb378f0afa7aee2468ce2c724a71c824d8',
    ],
];
/** Seed 13, 20 across and 50 down, every setting 0, in full. */
exports.smallestWorld = {
    seed: 13,
    width: 20,
    height: 50,
    rolls: 15413,
    map: `
IIIIITIIIIIIIITIITII
TOOOOOOOTOTOTOOOOOOO
OOOOOOOOOOOOOOOOOOOO
OOOOOOOOOOOOOOPOOOOO
OOOOOHHOOOOPOOFFOOOO
OOOOHHHMOOOPOHHHMOOO
OOOOOMHMOOPOHHHFPOOO
OOOOHHMMMOPHHHOFGOOO
OOOOMOPOHHFggOHOFOOO
OOOMHPOOHMpgOMOHFOOO
OOOOOMOHHHpGHMgOOOOO
OOOOSMOHOjHOHjMOOOOO
OOOFMMMHHHMOHgFPOOOO
OOFFMMMOHPMMgJOPOOOO
OOFOMHOMOMMMgTJPPTFO
OOOFMMOMMMMMMOJPHFOO
OOOOFOMFGOPOMMOMOPFO
OOOFOMMOHHHOHMMJJOOO
OOOOFOMMOHHHMMMMJMOO
OOOOGFMMHOHMOMMOHMOO
OOOOOHMMMOJHOMMMOMHO
OOOOOHMSMPHMMMMHFMOO
OOOOOHOMMPPOFOMMMOPM
OOOOMHOHOPOMgHOMMMPO
OOOOMMHHMMMFgPHMOMPP
OOOOMOHOMMMPpPMOMMPO
OOOOOFFPPMGOgPPMMMgP
OOOOOFfgOMGHpOPMMgOO
OOOOMFggpPOHHHPPOgSO
OOOOMJFPHMOHOMPPHgOO
OOOOSJJOMOMHHOPOHHGO
OOOOMOMMPPMOFPOFJOOO
OOOOMMOMMPOMHHHOJOOO
OOOOJMMOHOMHHHMGOOOO
OOOOSMMMOHMHOGHMFOOO
OOOSSMOMHMOFOHHFFOOO
OOOSSMMOMOMMFOFGOOOO
OOOJGMJJGHHFOOGOOOOO
OOOJJOJJOFHJOOOGOOOO
OOOOGMfJFOHPPGHOOOOO
OOOOGGMgMPTHPpHgFHOO
OOOOGMMgOHHOHggMPHOO
OOOOGGOMgHMOMMgMgHOO
OOOOOPOPMHMMOHHOgHOO
OOOOOOPHOPOMMHHHHgOO
OOOOOOHOPPOMHHgggHOO
OOOOOOHHHOOFOPgggHOO
OOOOOOHHHOOOOOHHgOOO
OOOOOTOHTOOOTOgTTHOO
ITITIITITIIIITIIIIII
`.trim(),
};
//# sourceMappingURL=originalWorlds.js.map