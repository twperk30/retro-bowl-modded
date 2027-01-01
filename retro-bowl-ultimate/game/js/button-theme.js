// Retint standard menu sprites only while drawing. Custom team artwork,
// disabled frames and the engine's pressed offsets stay with the renderer.
(function(w){
  'use strict';
  const navy=0x632c18; // GameMaker BGR
  for(const obj of w.JSON_game?.GMObjects||[]){
    if(!/^obj_button(?:_9s|_sqr|_thin|_small|_med|_med_slim)?$/.test(obj?.pName))continue;
    const draw=obj.DrawGUI;
    if(typeof draw!=='function')continue;
    function themed(inst){
      const g=w.global;
      if(!g||!inst||!inst.gmlactive)return draw.apply(this,arguments);
      const fill=inst.gmlcolour,shadow=g.gmlc_shadow,ink=inst.gmlcolour_text;
      const standard=fill!=null&&(fill===g.gmlc_background||fill===g.gmlc_buttons);
      const lightInk=standard&&(ink===0||ink===g.gmlc_background);
      try{
        g.gmlc_shadow=0;
        if(standard){
          inst.gmlcolour=navy;
          if(lightInk)inst.gmlcolour_text=0xffffff;
        }
        return draw.apply(this,arguments);
      }finally{
        g.gmlc_shadow=shadow;
        if(standard){
          inst.gmlcolour=fill;
          if(lightInk)inst.gmlcolour_text=ink;
        }
      }
    }
    obj.DrawGUI=themed;
    const name='gml_Object_'+obj.pName+'_Draw_64';
    if(w[name]===draw)w[name]=themed;
  }
})(window);
