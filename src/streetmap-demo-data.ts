export const demoCities = ['Goa','Delhi','Mumbai','Jaipur','Bengaluru'] as const;
export type DemoCity = typeof demoCities[number];
export const demoCategories = ['Hidden Places','Road Tips','Shortcuts','Local Knowledge'] as const;
export type DemoCategory = typeof demoCategories[number];

export type DemoLocation = {
  id: string; city: DemoCity; name: string; lat: number; lng: number;
  notes: {title: string; description: string; category: DemoCategory}[];
};

// Fictional, read-only examples. These are independent of the extension's data.
export const demoLocations: DemoLocation[] = [
  {id:'goa-shore',city:'Goa',name:'North Goa shoreline',lat:15.583,lng:73.746,notes:[
    {title:'Hidden beach access',category:'Hidden Places',description:'In this fictional example, a small footpath leads from the lane to a quieter patch of shoreline.'},
    {title:'Coastal walking tip',category:'Local Knowledge',description:'This example note suggests taking a look at the shoreline from the public path before heading down.'}
  ]},
  {id:'goa-road',city:'Goa',name:'Goa coastal lanes',lat:15.551,lng:73.781,notes:[
    {title:'Quieter coastal road',category:'Road Tips',description:'A sample note about a slower lane that runs parallel to the busier coastal road.'},
    {title:'Small junction ahead',category:'Road Tips',description:'In this example, a narrow junction is easier to spot when approaching from the side lane.'}
  ]},
  {id:'goa-local',city:'Goa',name:'Panaji waterfront area',lat:15.493,lng:73.825,notes:[
    {title:'A lesser-known local stop',category:'Hidden Places',description:'This illustrative note describes a small public viewing spot near the waterfront.'}
  ]},
  {id:'goa-walk',city:'Goa',name:'North Goa village lanes',lat:15.566,lng:73.803,notes:[
    {title:'Village walking route',category:'Shortcuts',description:'A fictional walking connection between the village lanes and a nearby public square.'},
    {title:'Morning lane tip',category:'Local Knowledge',description:'This sample note describes a quieter stretch for an early walk through the village.'}
  ]},
  {id:'goa-market',city:'Goa',name:'Goa market area',lat:15.533,lng:73.816,notes:[
    {title:'Local market entrance',category:'Local Knowledge',description:'An illustrative note about a smaller public entrance beside the market lane.'},
    {title:'Hidden courtyard',category:'Hidden Places',description:'This fictional example points to a public courtyard tucked behind the main street.'}
  ]},
  {id:'goa-inland',city:'Goa',name:'North Goa inland junction',lat:15.592,lng:73.822,notes:[
    {title:'Side-road connection',category:'Shortcuts',description:'A sample connection between two inland lanes, shown here for demonstration.'}
  ]},
  {id:'delhi-bridge',city:'Delhi',name:'Delhi bridge area',lat:28.664,lng:77.244,notes:[
    {title:'Shortcut bridge',category:'Shortcuts',description:'A fictional crossing that connects two neighbourhood lanes in this demonstration.'}
  ]},
  {id:'delhi-lane',city:'Delhi',name:'Central Delhi lanes',lat:28.626,lng:77.218,notes:[
    {title:'Useful neighbourhood route',category:'Shortcuts',description:'An example route through a quieter side lane between two local streets.'}
  ]},
  {id:'delhi-road',city:'Delhi',name:'South Delhi road area',lat:28.568,lng:77.206,notes:[
    {title:'Local road tip',category:'Road Tips',description:'This sample note points out that the smaller service lane may be easier to identify from the side street.'}
  ]},
  {id:'delhi-square',city:'Delhi',name:'Delhi neighbourhood square',lat:28.641,lng:77.255,notes:[
    {title:'Public square seating',category:'Local Knowledge',description:'A fictional note about a quieter seating area beside a neighbourhood square.'}
  ]},
  {id:'delhi-path',city:'Delhi',name:'Delhi park-side lanes',lat:28.598,lng:77.235,notes:[
    {title:'Park-side footpath',category:'Hidden Places',description:'This illustrative example describes a public footpath along the edge of a park.'}
  ]},
  {id:'mumbai-road',city:'Mumbai',name:'Mumbai waterfront roads',lat:18.949,lng:72.819,notes:[
    {title:'Alternative road example',category:'Road Tips',description:'A fictional alternative lane running behind the main waterfront road.'}
  ]},
  {id:'mumbai-lane',city:'Mumbai',name:'Mumbai neighbourhood lanes',lat:18.982,lng:72.835,notes:[
    {title:'Useful local shortcut',category:'Shortcuts',description:'A sample pedestrian connection between neighbouring streets.'}
  ]},
  {id:'mumbai-market',city:'Mumbai',name:'Mumbai market lanes',lat:18.968,lng:72.844,notes:[
    {title:'Market lane entrance',category:'Local Knowledge',description:'A fictional note about a side entrance to the market from a smaller lane.'}
  ]},
  {id:'mumbai-walk',city:'Mumbai',name:'Mumbai promenade area',lat:18.940,lng:72.825,notes:[
    {title:'Promenade approach',category:'Road Tips',description:'An example describing the pedestrian approach from a side street.'}
  ]},
  {id:'jaipur-route',city:'Jaipur',name:'Jaipur old city area',lat:26.923,lng:75.826,notes:[
    {title:'Less crowded route',category:'Shortcuts',description:'An illustrative side street used here as an example of a quieter walking route.'}
  ]},
  {id:'jaipur-local',city:'Jaipur',name:'Jaipur neighbourhood area',lat:26.914,lng:75.803,notes:[
    {title:'Neighbourhood tip',category:'Local Knowledge',description:'A fictional note about a local lane with small shops and a public resting spot.'}
  ]},
  {id:'jaipur-courtyard',city:'Jaipur',name:'Jaipur courtyard lanes',lat:26.932,lng:75.811,notes:[
    {title:'Quiet courtyard',category:'Hidden Places',description:'A sample note about a small public courtyard off a busy market lane.'}
  ]},
  {id:'jaipur-road',city:'Jaipur',name:'Jaipur connecting roads',lat:26.905,lng:75.832,notes:[
    {title:'Connecting lane tip',category:'Road Tips',description:'A fictional example about finding the narrower connecting lane at a junction.'}
  ]},
  {id:'bengaluru-road',city:'Bengaluru',name:'Central Bengaluru roads',lat:12.976,lng:77.600,notes:[
    {title:'Useful road information',category:'Road Tips',description:'This example describes a side road that meets the main street at a smaller junction.'}
  ]},
  {id:'bengaluru-lane',city:'Bengaluru',name:'Bengaluru neighbourhood lanes',lat:12.967,lng:77.610,notes:[
    {title:'Neighbourhood shortcut',category:'Shortcuts',description:'A fictional walking connection through a quieter neighbourhood lane.'}
  ]},
  {id:'bengaluru-park',city:'Bengaluru',name:'Bengaluru park-side area',lat:12.984,lng:77.612,notes:[
    {title:'Park-side meeting spot',category:'Local Knowledge',description:'An illustrative note about a public meeting point beside a park entrance.'}
  ]},
  {id:'bengaluru-path',city:'Bengaluru',name:'Bengaluru residential paths',lat:12.962,lng:77.593,notes:[
    {title:'Quiet walking lane',category:'Hidden Places',description:'A fictional example of a quieter public lane for a short neighbourhood walk.'}
  ]}
];
