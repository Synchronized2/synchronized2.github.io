export const heroes = {
    tiga: {
        name: "迪迦奥特曼", english: "ULTRAMAN TIGA", color: "#9276ff", secondary: "#ba3b62",
        source: "https://tsuburaya-prod.com/heroes/ultraman-tiga",
        stats: [["身高", "53 米"], ["体重", "44,000 吨"], ["初登场", "《迪迦奥特曼》"]],
        skill: "哉佩利敖光线", hotspot: "彩色计时器", detail: "位于胸口的彩色计时器是观察巨人状态的醒目标志。",
        forms: [
            ["复合型", "#8763db", "#be3766", "适合多种战况，速度与力量相对均衡。"],
            ["空中型", "#665ff1", "#4c60b8", "偏重速度和机动性。"],
            ["强力型", "#df483d", "#a32940", "偏重力量，适合近身战。"]
        ]
    },
    zero: {
        name: "赛罗奥特曼", english: "ULTRAMAN ZERO", color: "#4aa5ff", secondary: "#cc444c",
        source: "https://tsuburaya-prod.com/heroes/ultraman-zero",
        stats: [["身高", "49 米"], ["体重", "35,000 吨"], ["初登场", "《宇宙英雄之超银河传说》"]],
        skill: "Zero Twin Shoot", hotspot: "Zero Sluggers", detail: "赛罗头部的双镖可以取下使用，也可以组合成武器。"
    },
    ginga: {
        name: "银河奥特曼", english: "ULTRAMAN GINGA", color: "#54dfd7", secondary: "#6c5afb",
        source: "https://tsuburaya-prod.com/heroes/ultraman-ginga",
        stats: [["身高", "micro～∞"], ["体重", "0～∞"], ["初登场", "《银河奥特曼》"]],
        skill: "银河十字光线", hotspot: "银河水晶", detail: "身体的发光水晶呼应银河的等离子能量。这里用透明晶体展示。"
    }
};

export const chapters = [
    { title:"英雄索引", label:"INDEX", theme:"index", text:"从远古遗迹出发，经过宇宙空间站，抵达银河水晶深处。翻页或打开目录，选择要探索的英雄。", stamp:"英雄档案 · 收藏版" },
    { hero:"tiga", title:"沉睡的巨人", label:"ANCIENT RUINS", theme:"ruins", text:"远古时代的光之巨人沉睡在遗迹中，与真角大古相遇后再次守护地球。", stamp:"远古遗迹" },
    { hero:"tiga", title:"三种形态", label:"TYPE CHANGE", theme:"ruins", text:"迪迦可以在复合型、空中型和强力型之间切换。试着改变右侧展示体的配色与姿势。", stamp:"形态图解", forms:true },
    { hero:"tiga", title:"从遗迹到城市", label:"ZEPERION BEAM", theme:"city", text:"哉佩利敖光线是迪迦的代表性必杀技。在微缩城市中可以观察一段充能与发射的示意。", stamp:"哉佩利敖光线", special:true },
    { hero:"zero", title:"光之国的战士", label:"ORBITAL STATION", theme:"station", text:"赛罗是赛文奥特曼的儿子。他曾接受雷欧和阿斯特拉训练，后来在对抗贝利亚的战斗中登场。", stamp:"星际空间站" },
    { hero:"zero", title:"双镖与格斗", label:"ZERO SLUGGERS", theme:"station", text:"双镖既是投掷武器，也可以组合使用。赛罗还会使用 Emerium Slash 和 Wide Zero Shot。", stamp:"装备观察" },
    { hero:"zero", title:"双重光线", label:"ZERO TWIN SHOOT", theme:"orbit", text:"Zero Twin Shoot 是赛罗档案中列出的代表性必杀技。用右侧控制观看双重能量轨迹。", stamp:"双重光线", special:true },
    { hero:"ginga", title:"来自银河的光", label:"CRYSTAL NEBULA", theme:"crystal", text:"礼堂光得到银河火花后与银河奥特曼相遇。官方资料以范围记录银河的身高和体重。", stamp:"银河水晶场" },
    { hero:"ginga", title:"银河火花", label:"GINGA SPARK", theme:"crystal", text:"黑暗火花曾把奥特战士与怪兽变成火花人偶。礼堂光利用银河火花与人偶实体化。", stamp:"火花人偶档案" },
    { hero:"ginga", title:"十字能量", label:"GINGA CROSS SHOOT", theme:"nebula", text:"银河十字光线是圆谷官方档案列出的代表性必杀技。发光水晶与能量流在立体场景中交会。", stamp:"银河十字光线", special:true },
    { title:"三位英雄", label:"COMPARISON", theme:"compare", text:"比较三位英雄的身高、战斗特点和代表招式。银河的身高采用官方可变范围，无法按固定米数排列。", stamp:"并列展台" },
    { title:"英雄问答", label:"KNOWLEDGE CHECK", theme:"quiz", text:"谁的官方档案把身高列为 micro～∞？在下方选择答案。", stamp:"档案问答" }
];
