type PotListType = {
    id: string;
    name: string;
    thumbnail: string;
}

export const potList: PotListType[] = [
    {
        id:"pot-1",
        name:"Blue pot",
        thumbnail: "/pot/pot.png",
    },
    {
        id:"pot-2",
        name:"Yellow pot",
        thumbnail: "/pot/pot-1.png",
    }
]

export const getPotDetail = (id: string) : PotListType => {
    const data = potList.find((i) => i?.id === id)
    return data?.id ? data : {
        id:"pot-1",
        name:"Blue pot",
        thumbnail: "/pot/pot.png",
    }
}