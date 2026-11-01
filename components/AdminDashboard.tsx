"use client";

import Link from "next/link";
import {FormEvent,useCallback,useEffect,useState} from "react";
import {useRouter} from "next/navigation";
import {CastStudio,MediaLibrary,SortablePhotoEditor,type MediaItem} from "./AdminCatalogExtensions";
import {BatchImageUploader} from "./BatchImageUploader";
import {RemoteImage} from "./RemoteImage";
import {HomePhotoEditor} from "./HomePhotoEditor";
import {StreamingStudio} from "./StreamingStudio";
import {isLikelyEmbedInput,normalizeVideoSourceInput} from "@/lib/video-source-utils";

type Tab="overview"|"homeEditor"|"titles"|"cast"|"media"|"streaming"|"users"|"settings";
type SubtitleInput={language:string;label:string;fileUrl:string;kind:"subtitles"|"captions";isDefault?:boolean;timingOffset?:number};
type EpisodeInput={id?:string;editorId:string;title:string;seasonNumber:number;episodeNumber:number;synopsis:string;thumbnailUrl:string;durationMinutes:string;videoUrl:string;videoKind:"mp4"|"hls"|"embed";videoQuality:string;airDate:string;publishAt:string;published:boolean;subtitles:SubtitleInput[]};
const blank={title:"",type:"series",slug:"",alternativeTitle:"",sinhalaTitle:"",airDay:"",hasSinhalaSubtitles:false,synopsis:"",releaseYear:"",country:"South Korea",status:"completed",runtimeMinutes:"",imdbRating:"",imdbRatingIsEstimate:false,totalEpisodes:"",totalRuntimeMinutes:"",posterUrl:"",backdropUrl:"",videoUrl:"",contentRating:"",genres:"",subtitleLanguages:"",published:false,featured:false,featuredOrder:0};
const tabs:[Tab,string][]=[["overview","Overview"],["homeEditor","Home editor"],["titles","Content"],["cast","Cast & crew"],["media","Media library"],["streaming","Streaming"],["users","Users"],["settings","Site settings"]];
const nextEditorId=()=>crypto.randomUUID();
function subtitleLanguagesText(value:unknown):string {
  if(Array.isArray(value))return value.filter((item):item is string=>typeof item==="string").join(", ");
  if(typeof value!=="string"||!value.trim())return "";
  try{const parsed=JSON.parse(value);return Array.isArray(parsed)?parsed.filter((item):item is string=>typeof item==="string").join(", "):value;}catch{return value;}
}
function previewImageUrl(value:string):string|null {
  if(/^\/drama-media\/[a-z0-9][a-z0-9._/-]*\.(?:jpe?g|png|webp|avif)$/i.test(value.trim())&&!value.includes(".."))return value.trim();
  try { const url=new URL(value.trim()); return url.protocol==="https:"&&url.hostname?url.toString():null; }
  catch { return null; }
}

function CountUpStat({value}:{value:unknown}) {
  const target=Number(value);
  const [count,setCount]=useState(0);
  useEffect(()=>{
    if(!Number.isFinite(target)){setCount(0);return;}
    if(window.matchMedia("(prefers-reduced-motion: reduce)").matches){setCount(target);return;}
    let frame=0;
    const started=performance.now();
    const tick=(now:number)=>{
      const progress=Math.min(1,(now-started)/650);
      const eased=1-Math.pow(1-progress,3);
      setCount(Math.round(target*eased));
      if(progress<1)frame=window.requestAnimationFrame(tick);
    };
    frame=window.requestAnimationFrame(tick);
    return()=>window.cancelAnimationFrame(frame);
  },[target]);
  return <>{count.toLocaleString()}</>;
}

export function AdminDashboard({name}:{name:string}) {
  const [tab,setTab]=useState<Tab>("overview");
  const [overview,setOverview]=useState<any>(null),[titles,setTitles]=useState<any[]>([]),[users,setUsers]=useState<any[]>([]),[settings,setSettings]=useState<any>({}),[mediaAssets,setMediaAssets]=useState<any[]>([]),[storageConfigured,setStorageConfigured]=useState<boolean|null>(null);
  const [form,setForm]=useState<any>(blank),[gallery,setGallery]=useState<{url:string;caption:string;attribution:string}[]>([]),[episodes,setEpisodes]=useState<EpisodeInput[]>([]),[titleSubtitles,setTitleSubtitles]=useState<SubtitleInput[]>([]),[titleSubtitleUpload,setTitleSubtitleUpload]=useState(-1),[editing,setEditing]=useState(false),[loadingTitleId,setLoadingTitleId]=useState(""),[query,setQuery]=useState(""),[message,setMessage]=useState(""),[error,setError]=useState(""),[busy,setBusy]=useState(false),[importingCatalog,setImportingCatalog]=useState(false);
  const router=useRouter();

  const loadOverview=useCallback(async()=>{const response=await fetch("/api/admin/overview");if(response.status===403){router.replace("/admin/login");return;}const data=await response.json();if(!response.ok)throw new Error(data.error||"Dashboard overview could not be loaded.");setOverview(data);},[router]);
  const loadTitles=useCallback(async()=>{const response=await fetch("/api/admin/titles");if(response.status===403){router.replace("/admin/login");return;}const data=await response.json();if(!response.ok)throw new Error(data.error||"Content could not be loaded.");setTitles(data.items||[]);},[router]);
  const loadUsers=useCallback(async(search=query)=>{const response=await fetch("/api/admin/users?q="+encodeURIComponent(search));if(response.status===403){router.replace("/admin/login");return;}const data=await response.json();if(!response.ok)throw new Error(data.error||"User accounts could not be loaded.");setUsers(data.items||[]);},[query,router]);
  const loadSettings=useCallback(async()=>{const response=await fetch("/api/admin/settings");if(response.status===403){router.replace("/admin/login");return;}const data=await response.json();if(!response.ok)throw new Error(data.error||"Site settings could not be loaded.");setSettings(data.settings||{});},[router]);
  const loadMedia=useCallback(async()=>{const response=await fetch("/api/admin/media");if(response.status===403){router.replace("/admin/login");return;}const data=await response.json();if(!response.ok)throw new Error(data.error||"Media library could not be loaded.");setMediaAssets(data.items||[]);setStorageConfigured(data.storageConfigured===true);},[router]);
  useEffect(()=>{void Promise.all([loadOverview(),loadTitles(),loadSettings()]).catch(reason=>setError(reason instanceof Error?reason.message:"Admin data could not be loaded."));},[loadOverview,loadSettings,loadTitles]);
  useEffect(()=>{if(tab==="titles"||tab==="cast"||tab==="homeEditor")void loadMedia().catch(reason=>setError(reason instanceof Error?reason.message:"Media library could not be loaded."));},[tab,loadMedia]);
  useEffect(()=>{if(tab!=="users")return;const timer=setTimeout(()=>void loadUsers().catch(reason=>setError(reason instanceof Error?reason.message:"User accounts could not be loaded.")),220);return()=>clearTimeout(timer);},[tab,loadUsers]);

  async function edit(item:any) {
    setLoadingTitleId(item.id);setError("");setMessage("");
    try{
      const response=await fetch("/api/admin/titles?id="+encodeURIComponent(item.id),{cache:"no-store"});
      if(response.status===403){router.replace("/admin/login");return;}
      const data=await response.json();if(!response.ok)throw new Error(data.error||"The title could not be loaded for editing.");
      const saved=data.items?.[0];if(!saved)throw new Error("That title could not be found. Refresh the catalog and try again.");
      setForm({title:saved.title,type:saved.type,slug:saved.slug,alternativeTitle:saved.alternative_title||"",sinhalaTitle:saved.sinhala_title||"",airDay:saved.air_day||"",hasSinhalaSubtitles:Number(saved.has_sinhala_subtitles)===1,synopsis:saved.synopsis||"",releaseYear:saved.release_year==null?"":String(saved.release_year),country:saved.country||"",status:saved.status||"completed",runtimeMinutes:saved.runtime_minutes==null?"":String(saved.runtime_minutes),imdbRating:saved.imdb_rating==null?"":String(saved.imdb_rating),imdbRatingIsEstimate:Number(saved.imdb_rating_is_estimate)===1,totalEpisodes:saved.total_episodes==null?"":String(saved.total_episodes),totalRuntimeMinutes:saved.total_runtime_minutes==null?"":String(saved.total_runtime_minutes),posterUrl:saved.poster_url||"",backdropUrl:saved.backdrop_url||"",videoUrl:saved.video_url||"",contentRating:saved.content_rating||"",genres:Array.isArray(saved.genres)?saved.genres.join(", "):"",subtitleLanguages:subtitleLanguagesText(saved.subtitle_languages),published:Number(saved.published)===1,featured:Number(saved.featured)===1,featuredOrder:Number(saved.featured_order)||0,id:saved.id});
      setTitleSubtitles((saved.titleSubtitles||[]).map((track:any)=>({language:track.language||"",label:track.label||"",fileUrl:track.fileUrl||"",kind:track.kind==="captions"?"captions":"subtitles",isDefault:Number(track.isDefault)===1,timingOffset:Number(track.timingOffset)||0})));
      setEpisodes((saved.episodes||[]).map((episode:any)=>({id:episode.id,editorId:nextEditorId(),title:episode.title,seasonNumber:Number(episode.season_number)||1,episodeNumber:Number(episode.episode_number)||1,synopsis:episode.synopsis||"",thumbnailUrl:episode.thumbnail_url||"",durationMinutes:episode.duration_minutes==null?"":String(episode.duration_minutes),videoUrl:episode.video_url||"",videoKind:episode.video_kind==="embed"?"embed":episode.video_kind==="hls"?"hls":"mp4",videoQuality:episode.video_quality||"auto",airDate:episode.air_date||"",publishAt:episode.publish_at?String(episode.publish_at).replace(" ","T").slice(0,16):"",published:Number(episode.published)!==0,subtitles:(episode.subtitles||[]).map((track:any)=>({language:track.language||"",label:track.label||"",fileUrl:track.fileUrl||"",kind:track.kind==="captions"?"captions":"subtitles",isDefault:Number(track.isDefault)===1,timingOffset:Number(track.timingOffset)||0}))})));
      setGallery((saved.gallery||[]).map((image:any)=>({url:image.image_url,caption:image.caption||"",attribution:image.attribution||""})));
      setEditing(true);setTab("titles");window.scrollTo({top:0,behavior:"smooth"});
    }catch(reason){setError(reason instanceof Error?reason.message:"The title could not be loaded for editing.");}
    finally{setLoadingTitleId("");}
  }
  function newTitle(type:"series"|"movie"="series"){setForm({...blank,type});setGallery([]);setEpisodes([]);setTitleSubtitles([]);setEditing(true);setTab("titles");setMessage("");setError("");}
  function updateTitleSubtitle(index:number,change:Partial<SubtitleInput>){setTitleSubtitles(current=>current.map((track,i)=>i===index?{...track,...change}:track));}
  async function uploadTitleSubtitle(index:number,file:File){
    setTitleSubtitleUpload(index);setError("");
    try{
      const formData=new FormData();formData.set("file",file);
      const response=await fetch("/api/admin/subtitles",{method:"POST",body:formData});
      const data=await response.json();
      if(response.status===403){router.replace("/admin/login");return;}
      if(!response.ok)throw new Error(data.error||"The subtitle file could not be uploaded.");
      updateTitleSubtitle(index,{fileUrl:data.url});setMessage("Subtitle uploaded. Save the movie to keep this track.");
    }catch(reason){setError(reason instanceof Error?reason.message:"The subtitle file could not be uploaded.");}
    finally{setTitleSubtitleUpload(-1);}
  }
  async function saveTitle(event:FormEvent) {
    event.preventDefault();setBusy(true);setError("");setMessage("");
    const episodesForSave=form.type!=="movie"?episodes.map(({editorId,...episode})=>({...episode,durationMinutes:episode.durationMinutes===""?null:Number(episode.durationMinutes)})):[];
    const body={...form,genres:form.genres.split(",").map((value:string)=>value.trim()).filter(Boolean),subtitleLanguages:form.subtitleLanguages.split(",").map((value:string)=>value.trim()).filter(Boolean),episodes:episodesForSave,titleSubtitles,gallery:gallery.filter(image=>image.url.trim())};
    try{const response=await fetch("/api/admin/titles",{method:form.id?"PUT":"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});const data=await response.json();if(!response.ok)throw new Error(data.error||"The title could not be saved.");setMessage("Title saved.");setEditing(false);await Promise.all([loadTitles(),loadOverview()]);}
    catch(reason){setError(reason instanceof Error?reason.message:"Please try again.");}
    finally{setBusy(false);}
  }
  async function importProvidedCatalog(slug?:string) {
    const singleDramaName=slug==="doctor-stranger"?"Doctor Stranger":slug==="reborn-rookie"?"Reborn Rookie":null;
    const confirmation=singleDramaName
      ? `Add ${singleDramaName} with its supplied poster, backdrop, cast, and details? If it already exists, it will be left unchanged.`
      : "Import the 12 supplied dramas with their posters, backdrops, genres, ratings, and cast? Existing titles with matching slugs will be updated.";
    if(!confirm(confirmation))return;
    setImportingCatalog(true);setError("");setMessage("");
    try {
      const endpoint=slug?`/api/admin/catalog-import?slug=${encodeURIComponent(slug)}`:"/api/admin/catalog-import";
      const response=await fetch(endpoint,{method:"POST"});
      if(response.status===403){router.replace("/admin/login");return;}
      const data=await response.json();if(!response.ok)throw new Error(data.error||"The supplied drama list could not be imported.");
      setMessage(singleDramaName
        ? data.created?`${singleDramaName} added with its poster, backdrop, cast, and details.`:`${singleDramaName} already exists, so its current details were left unchanged.`
        : `${data.created} new dramas added, ${data.updated} existing dramas updated, and ${data.castLinked} cast links saved. Spring Fever has no matching image in the files supplied.`);
      await Promise.all([loadTitles(),loadOverview()]);
    } catch(reason){setError(reason instanceof Error?reason.message:"The drama list could not be imported.");}
    finally{setImportingCatalog(false);}
  }
  async function deleteTitle(item:any) {
    if(!confirm(`Delete “${item.title}” and its episodes? This cannot be undone.`))return;
    setError("");
    try{const response=await fetch("/api/admin/titles?id="+encodeURIComponent(item.id),{method:"DELETE"});const data=await response.json();if(!response.ok)throw new Error(data.error||"Could not delete the title.");if(form.id===item.id)setEditing(false);setMessage("Title deleted.");await Promise.all([loadTitles(),loadOverview()]);}
    catch(reason){setError(reason instanceof Error?reason.message:"Could not delete the title.");}
  }
  async function toggleUser(user:any) {
    const status=user.status==="active"?"disabled":"active";
    if(!confirm((status==="disabled"?"Disable ":"Re-enable ")+user.email+"?"))return;
    const response=await fetch("/api/admin/users",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({userId:user.id,status})});const data=await response.json();
    if(!response.ok){setError(data.error||"Account update failed.");return;}
    await Promise.all([loadUsers(),loadOverview()]);
  }
  async function saveSettings(event:FormEvent) {
    event.preventDefault();setError("");setMessage("");
    const response=await fetch("/api/admin/settings",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify(settings)});const data=await response.json();
    if(!response.ok){setError(data.error||"Settings could not be saved.");return;}
    setMessage("Settings saved.");
  }
  async function logout(){await fetch("/api/auth/logout",{method:"POST"});router.push("/admin/login");router.refresh();}
  const pageTitle=tabs.find(([key])=>key===tab)?.[1]||"Admin";
  const mediaUrls=mediaAssets.map(asset=>asset.url);
  const posterPreview=previewImageUrl(form.posterUrl);
  const backdropPreview=previewImageUrl(form.backdropUrl);

  return <main className="admin-layout">
    <aside className="admin-sidebar"><Link href="/" className="brand"><span className="brand-mark">✦</span><span>dear<span className="brand-script">drama</span><small>ADMIN STUDIO</small></span></Link><span className="admin-label">WORKSPACE</span><nav className="admin-nav">{tabs.map(([key,label])=><button key={key} type="button" className={tab===key?"active":""} onClick={()=>{setTab(key);setMessage("");setError("");}}>{label}</button>)}</nav><div className="admin-side-foot"><span>Signed in as {name}</span><button className="button button-glass" onClick={logout}>Sign out</button><Link href="/">← Public site</Link></div></aside>
    <section className="admin-content">
      <div className="admin-topbar"><div><span>DEARDRAMA · ADMIN STUDIO</span><h1>{pageTitle}</h1><div className="admin-mobile-title">Signed in as {name}</div></div><span className="status-pill live">● Protected session</span></div>
      {message&&<p className="admin-message" role="status">{message}</p>}{error&&<p className="admin-message admin-error" role="alert">{error}</p>}

      {tab==="overview"&&<>
        <div className="admin-page-intro"><h2>Good to see you, {name.split(" ")[0]}.</h2><p>Here is what’s in your DearDrama database right now.</p></div>
        <div className="admin-quick-actions"><button className="button button-primary" onClick={()=>newTitle("series")}>＋ Add drama</button><button className="button button-glass" onClick={()=>newTitle("movie")}>＋ Add movie</button><button className="button button-glass" onClick={()=>{setTab("cast");setMessage("");setError("");}}>＋ Add cast member</button><button className="button button-glass" onClick={()=>setTab("media")}>＋ Upload photos</button></div>
        <div className="admin-stats">{[["Registered users",overview?.stats?.users],["Movies",overview?.stats?.movies],["Series",overview?.stats?.series],["Variety shows",overview?.stats?.variety],["Episodes",overview?.stats?.episodes],["Published",overview?.stats?.published],["Drafts",overview?.stats?.drafts],["Cast profiles",overview?.stats?.cast],["Uploaded images",overview?.stats?.media]].map(([label,value])=><div className="admin-stat" key={label as string}><span>{label}</span><strong>{value==null?"—":<CountUpStat value={value}/>}</strong></div>)}</div>
        <section className="admin-section"><div className="admin-section-title"><h3>Recent content updates</h3><button onClick={()=>setTab("titles")}>Manage content →</button></div><AdminTitleTable items={overview?.titles||[]} onEdit={edit} onDelete={deleteTitle} loadingId={loadingTitleId}/></section>
        <section className="admin-section"><div className="admin-section-title"><h3>Recent administrator activity</h3></div>{overview?.audit?.length?<div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Action</th><th>Record</th><th>Admin</th><th>When</th></tr></thead><tbody>{overview.audit.map((entry:any,index:number)=><tr key={index}><td>{entry.action}</td><td>{entry.entity_type} · {entry.entity_id.slice(0,8)}</td><td>{entry.email||"Account removed"}</td><td>{entry.created_at}</td></tr>)}</tbody></table></div>:<p className="admin-notice">No sensitive actions have been recorded yet.</p>}</section>
      </>}

      {tab==="homeEditor"&&<HomePhotoEditor titles={titles} assets={mediaAssets} storageConfigured={storageConfigured} onSaved={async()=>{await Promise.all([loadTitles(),loadOverview()]);}} onAssetsChanged={loadMedia} onAddTitle={()=>newTitle("series")}/>}

      {tab==="titles"&&<>
        <div className="admin-page-intro"><h2>Content library</h2><p>Create and edit movies, series, genres, episodes, galleries, and authorized media URLs.</p></div>
        <div className="admin-section"><div className="admin-section-title"><h3>{editing?(form.id?"Edit title":"New title"):"All titles"}</h3><div className="admin-actions">{!editing&&<><button className="button button-glass" type="button" disabled={importingCatalog} onClick={()=>void importProvidedCatalog("doctor-stranger")}>{importingCatalog?"Adding…":"＋ Add Doctor Stranger"}</button><button className="button button-glass" type="button" disabled={importingCatalog} onClick={()=>void importProvidedCatalog("reborn-rookie")}>{importingCatalog?"Adding…":"＋ Add Reborn Rookie"}</button><button className="button button-glass" type="button" disabled={importingCatalog} onClick={()=>void importProvidedCatalog()}>{importingCatalog?"Adding dramas…":"Import supplied dramas"}</button></>}<button className="button button-primary" type="button" onClick={()=>newTitle()}>＋ Add title</button>{editing&&<button className="button button-glass" type="button" onClick={()=>setEditing(false)}>Cancel edit</button>}</div></div>
          {editing&&<form className="admin-editor" onSubmit={saveTitle}>
            <datalist id="admin-media-urls">{mediaUrls.map(url=><option key={url} value={url}/>)}</datalist>
            <label>Title<input required maxLength={160} value={form.title} onChange={event=>setForm({...form,title:event.target.value})}/></label><label>Type<select value={form.type} onChange={event=>setForm({...form,type:event.target.value})}><option value="series">Series</option><option value="movie">Movie</option><option value="variety">Variety show</option></select></label>
            <label>URL slug<input value={form.slug} onChange={event=>setForm({...form,slug:event.target.value})} placeholder="generated-from-title"/></label><label>Alternative title<input value={form.alternativeTitle} maxLength={160} onChange={event=>setForm({...form,alternativeTitle:event.target.value})}/></label>
            <label>Release year<input type="number" min="1900" max="2100" value={form.releaseYear} onChange={event=>setForm({...form,releaseYear:event.target.value})}/></label><label>Country<input value={form.country} maxLength={100} onChange={event=>setForm({...form,country:event.target.value})}/></label>
            <label>Sinhala title<input value={form.sinhalaTitle} maxLength={160} onChange={event=>setForm({...form,sinhalaTitle:event.target.value})} placeholder="Optional display title"/></label><label>Weekly air day<select value={form.airDay} onChange={event=>setForm({...form,airDay:event.target.value})}><option value="">Not set</option>{["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"].map(day=><option key={day}>{day}</option>)}</select></label>
            <label>Completion status<select value={form.status} onChange={event=>setForm({...form,status:event.target.value})}><option value="ongoing">Ongoing</option><option value="completed">Completed</option><option value="upcoming">Upcoming</option></select></label><label>{form.type!=="movie"?"Runtime per episode (minutes)":"Runtime (minutes)"}<input type="number" min="1" step="1" inputMode="numeric" value={form.runtimeMinutes} onChange={event=>setForm({...form,runtimeMinutes:event.target.value})}/></label>
            {form.type!=="movie"&&<><label>Total episodes<input type="number" min="1" max="500" step="1" inputMode="numeric" value={form.totalEpisodes} onChange={event=>setForm({...form,totalEpisodes:event.target.value})}/></label><label>Total runtime (minutes)<input type="number" min="1" max="500000" step="1" inputMode="numeric" value={form.totalRuntimeMinutes} onChange={event=>setForm({...form,totalRuntimeMinutes:event.target.value})}/></label></>}
            <label>IMDb rating (out of 10)<input type="number" min="0" max="10" step="0.1" inputMode="decimal" value={form.imdbRating} onChange={event=>setForm({...form,imdbRating:event.target.value})}/><small>Ratings can change; only enter a score you want to display.</small></label>
            <label className="wide">Synopsis<textarea maxLength={5000} value={form.synopsis} onChange={event=>setForm({...form,synopsis:event.target.value})}/></label>
            <label>Genre names<input value={form.genres} onChange={event=>setForm({...form,genres:event.target.value})} placeholder="Romance, Healing Romance"/></label><label>Subtitle languages<input value={form.subtitleLanguages} onChange={event=>setForm({...form,subtitleLanguages:event.target.value})} placeholder="English, Korean"/></label>
            <label>Poster URL<input list="admin-media-urls" type="text" value={form.posterUrl} onChange={event=>setForm({...form,posterUrl:event.target.value})} placeholder="/drama-media/poster.jpg or HTTPS URL"/>{!!mediaAssets.length&&<select aria-label="Choose an uploaded poster" value={mediaAssets.some(asset=>asset.url===form.posterUrl)?form.posterUrl:""} onChange={event=>setForm({...form,posterUrl:event.target.value})}><option value="">Choose from media library…</option>{mediaAssets.map(asset=><option key={asset.id} value={asset.url}>{asset.filename} · {asset.role}</option>)}</select>}{posterPreview?<div className="admin-image-url-preview admin-image-url-preview-poster" role="img" aria-label="Poster preview"><RemoteImage src={posterPreview} alt="Poster preview" sizes="110px" fallbackLabel="Poster preview"/></div>:<small className="admin-image-preview-hint">Use a bundled /drama-media image or a complete HTTPS image URL. Save the title to apply it.</small>}</label>
            <label>Backdrop URL<input list="admin-media-urls" type="text" value={form.backdropUrl} onChange={event=>setForm({...form,backdropUrl:event.target.value})} placeholder="/drama-media/backdrop.jpg or HTTPS URL"/>{!!mediaAssets.length&&<select aria-label="Choose an uploaded backdrop" value={mediaAssets.some(asset=>asset.url===form.backdropUrl)?form.backdropUrl:""} onChange={event=>setForm({...form,backdropUrl:event.target.value})}><option value="">Choose from media library…</option>{mediaAssets.map(asset=><option key={asset.id} value={asset.url}>{asset.filename} · {asset.role}</option>)}</select>}{backdropPreview?<div className="admin-image-url-preview admin-image-url-preview-backdrop" role="img" aria-label="Backdrop preview"><RemoteImage src={backdropPreview} alt="Backdrop preview" sizes="(max-width: 650px) 100vw, 540px" fallbackLabel="Backdrop preview"/></div>:<small className="admin-image-preview-hint">Use a bundled /drama-media image or a complete HTTPS image URL. Save the title to apply it.</small>}</label>
            <label>Content rating (only if verified)<input value={form.contentRating} onChange={event=>setForm({...form,contentRating:event.target.value})}/></label><label>Film video URL or iframe code<input type="text" inputMode="url" autoCapitalize="none" autoCorrect="off" value={form.videoUrl} onChange={event=>setForm({...form,videoUrl:event.target.value})} placeholder="MP4/HLS URL, embed URL, or iframe code"/>{isLikelyEmbedInput(form.videoUrl)&&<small>Embed detected. Only the safe iframe source URL will be saved.</small>}</label>
            {form.type==="movie"&&<section className="admin-subtitle-editor wide"><div className="admin-section-title"><div><strong>Movie subtitles</strong><small>Add a public WebVTT URL or upload a UTF-8 .srt/.vtt file. Sinhala is selected by default when available.</small></div><button type="button" disabled={titleSubtitles.length>=20} onClick={()=>setTitleSubtitles(current=>[...current,{language:"si",label:"Sinhala",fileUrl:"",kind:"subtitles",isDefault:current.length===0,timingOffset:0}])}>＋ Add track</button></div>
              {titleSubtitles.map((track,index)=><div className="admin-subtitle-row" key={`${index}-${track.language}`}><label>Language<input required maxLength={20} value={track.language} onChange={event=>updateTitleSubtitle(index,{language:event.target.value})} placeholder="si, en, ko"/></label><label>Label<input required maxLength={80} value={track.label} onChange={event=>updateTitleSubtitle(index,{label:event.target.value})} placeholder="Sinhala"/></label><label>Track URL<input required type="url" value={track.fileUrl} onChange={event=>updateTitleSubtitle(index,{fileUrl:event.target.value})} placeholder="https://…/captions.vtt"/><small>Use a public WebVTT URL or upload a subtitle file.</small><input className="admin-subtitle-file" type="file" accept=".srt,.vtt,text/vtt,application/x-subrip" aria-label={`Upload ${track.label||"movie"} subtitle file`} disabled={titleSubtitleUpload>=0} onChange={event=>{const file=event.target.files?.[0];if(file)void uploadTitleSubtitle(index,file);event.currentTarget.value="";}}/>{titleSubtitleUpload===index&&<small role="status">Uploading and converting subtitle…</small>}</label><label>Type<select value={track.kind} onChange={event=>updateTitleSubtitle(index,{kind:event.target.value as SubtitleInput["kind"]})}><option value="subtitles">Subtitles</option><option value="captions">Captions</option></select></label><label><span>Default track</span><span className="admin-inline-check"><input type="checkbox" checked={track.isDefault===true} onChange={event=>setTitleSubtitles(current=>current.map((item,i)=>({...item,isDefault:i===index?event.target.checked:false})))}/> Preferred</span></label><label>Timing offset (seconds)<input type="number" min="-60" max="60" step="0.5" value={track.timingOffset??0} onChange={event=>updateTitleSubtitle(index,{timingOffset:Number(event.target.value)})}/></label><button type="button" className="row-remove" aria-label={`Remove movie subtitle track ${index+1}`} onClick={()=>setTitleSubtitles(current=>current.filter((_,i)=>i!==index))}>×</button></div>)}
              {!titleSubtitles.length&&<p className="admin-muted">No movie subtitle tracks added.</p>}
            </section>}
            <BatchImageUploader title="Upload title images" description="Drop several files at once; assign each as a poster, backdrop, or gallery photo. Save this title to persist the assignments." roles={[{value:"poster",label:"Main poster"},{value:"backdrop",label:"Hero backdrop"},{value:"gallery",label:"Gallery photo"}]} storageConfigured={storageConfigured} onUploaded={(asset,role)=>{if(role==="poster")setForm((current:any)=>({...current,posterUrl:asset.url}));else if(role==="backdrop")setForm((current:any)=>({...current,backdropUrl:asset.url}));else setGallery((current:{url:string;caption:string;attribution:string}[])=>current.length>=30?current:[...current,{url:asset.url,caption:asset.filename.replace(/\.[^.]+$/,""),attribution:""}]);setMessage("Image uploaded and assigned. Save the title to keep the association.");}}/>
      {form.type!=="movie"&&<EpisodeEditor episodes={episodes} setEpisodes={setEpisodes} assets={mediaAssets}/>}
            <SortablePhotoEditor label="Title gallery" description="Drag photographs to reorder; use the arrow buttons for keyboard-accessible ordering." photos={gallery} onChange={setGallery} assets={mediaAssets} emptyText="No gallery images added yet."/>
            <div className="admin-checks wide"><label><input type="checkbox" checked={form.published} onChange={event=>setForm({...form,published:event.target.checked})}/> Published</label><label><input type="checkbox" checked={form.featured} onChange={event=>setForm({...form,featured:event.target.checked})}/> Feature on home page</label><label><input type="checkbox" checked={form.imdbRatingIsEstimate} onChange={event=>setForm({...form,imdbRatingIsEstimate:event.target.checked})}/> IMDb rating is estimated</label><label><input type="checkbox" checked={form.hasSinhalaSubtitles} onChange={event=>setForm({...form,hasSinhalaSubtitles:event.target.checked})}/> Sinhala subtitles available</label></div>
            {form.featured&&<label className="wide">Homepage feature order<input type="number" min="0" max="10000" value={form.featuredOrder} onChange={event=>setForm({...form,featuredOrder:event.target.value})}/><small>Lower numbers appear first in the homepage hero carousel.</small></label>}
            <div className="admin-actions wide"><button disabled={busy} className="button button-primary">{busy?"Saving…":"Save title"}</button><button type="button" className="button button-glass" onClick={()=>setEditing(false)}>Cancel</button></div>
          </form>}
        </div>
        <section className="admin-section"><div className="admin-section-title"><h3>Catalog</h3></div><AdminTitleTable items={titles} onEdit={edit} onDelete={deleteTitle} loadingId={loadingTitleId}/></section>
        <p className="admin-notice">Poster and backdrop fields accept HTTPS image URLs or uploaded library images. Video URLs must be yours to distribute or otherwise licensed.</p>
      </>}

      {tab==="cast"&&<CastStudio assets={mediaAssets} storageConfigured={storageConfigured}/>}
      {tab==="media"&&<MediaLibrary onChanged={()=>void loadMedia()}/>}
      {tab==="streaming"&&<StreamingStudio/>}

      {tab==="users"&&<>
        <div className="admin-page-intro"><h2>Community accounts</h2><p>Only basic account details are shown. Public registration cannot grant admin access.</p></div>
        <section className="admin-section"><div className="admin-section-title"><h3>Registered users</h3><input className="admin-search" value={query} onChange={event=>setQuery(event.target.value)} placeholder="Search email or display name"/></div><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Display name</th><th>Email</th><th>Status</th><th>Joined</th><th>Action</th></tr></thead><tbody>{users.map(user=><tr key={user.id}><td>{user.display_name}</td><td>{user.email}</td><td><span className={"status-pill "+(user.status==="active"?"live":"draft")}>{user.status}</span></td><td>{user.created_at}</td><td><button onClick={()=>void toggleUser(user)}>{user.status==="active"?"Disable":"Re-enable"}</button></td></tr>)}</tbody></table></div></section>
        <p className="admin-notice">Administrator roles are created with the secure one-time CLI procedure documented in README. Role changes are not available through this public-facing account manager.</p>
      </>}

      {tab==="settings"&&<>
        <div className="admin-page-intro"><h2>Site identity</h2><p>These fields are stored in the database and can be changed at any time.</p></div>
        <form className="settings-card" onSubmit={saveSettings}><label>Brand name<input value={settings.brand||""} onChange={event=>setSettings({...settings,brand:event.target.value})}/></label><label>Tagline<input value={settings.tagline||""} onChange={event=>setSettings({...settings,tagline:event.target.value})}/></label><label>Contact email<input type="email" value={settings.contactEmail||""} onChange={event=>setSettings({...settings,contactEmail:event.target.value})}/></label><label>About copy<textarea value={settings.about||""} onChange={event=>setSettings({...settings,about:event.target.value})}/></label><button className="button button-primary">Save site settings</button></form>
      </>}
    </section>
  </main>;
}

function EpisodeEditor({episodes,setEpisodes,assets}:{episodes:EpisodeInput[];setEpisodes:React.Dispatch<React.SetStateAction<EpisodeInput[]>>;assets:MediaItem[]}) {
  const [subtitleUpload,setSubtitleUpload]=useState("");
  const [subtitleError,setSubtitleError]=useState("");
  const [bulkText,setBulkText]=useState("");
  const [bulkNotice,setBulkNotice]=useState("");
  function update(id:string,change:Partial<EpisodeInput>){setEpisodes(episodes.map(episode=>episode.editorId===id?{...episode,...change}:episode));}
  async function uploadSubtitle(episodeId:string,trackIndex:number,file:File){
    setSubtitleUpload(`${episodeId}:${trackIndex}`);setSubtitleError("");
    try{const body=new FormData();body.set("file",file);const response=await fetch("/api/admin/subtitles",{method:"POST",body});const result=await response.json();if(!response.ok)throw new Error(result.error||"Subtitle upload failed.");
      setEpisodes(current=>current.map(episode=>episode.editorId!==episodeId?episode:{...episode,subtitles:episode.subtitles.map((track,index)=>index===trackIndex?{...track,fileUrl:result.url,label:track.label||file.name.replace(/\.(srt|vtt)$/i,"")}:track)}));
    }catch(reason){setSubtitleError(reason instanceof Error?reason.message:"Subtitle upload failed.");}
    finally{setSubtitleUpload("");}
  }
  function importBulkRows(){
    const season=Math.max(1,...episodes.map(episode=>episode.seasonNumber));
    const rows=bulkText.split(/\r?\n/).map(line=>line.trim()).filter(Boolean);
    const parsed:EpisodeInput[]=[];const invalid:string[]=[];
    for(const [index,row] of rows.entries()){
      const fields=row.includes("\t")?row.split("\t"):row.match(/(?:"([^"]*(?:""[^"]*)*)"|([^,]*))(?:,|$)/g)?.map(value=>value.replace(/,$/,"").replace(/^"|"$/g,"").replace(/""/g,'"').trim())||[];
      const number=Number(fields[0]),title=(fields[1]||"").trim(),videoUrl=(fields[2]||"").trim(),quality=(fields[3]||"auto").trim().toLowerCase();
      if(!Number.isInteger(number)||number<1||number>500||!title||title.length>160||!(["auto","480p","720p","1080p"].includes(quality))||(videoUrl&&!normalizeVideoSourceInput(videoUrl))){invalid.push(String(index+1));continue;}
      const detected=normalizeVideoSourceInput(videoUrl);
      parsed.push({editorId:nextEditorId(),title,seasonNumber:season,episodeNumber:number,synopsis:"",thumbnailUrl:"",durationMinutes:"",videoUrl,videoKind:detected?.kind||"mp4",videoQuality:quality,airDate:"",publishAt:"",published:true,subtitles:[]});
    }
    if(parsed.length)setEpisodes(current=>[...current,...parsed]);
    setBulkNotice(`${parsed.length} episode${parsed.length===1?"":"s"} added${invalid.length?`; skipped invalid row${invalid.length===1?"":"s"} ${invalid.join(", ")}`:"."}`);
    if(parsed.length)setBulkText("");
  }
  function addEpisode(seasonNumber:number){const number=episodes.filter(episode=>episode.seasonNumber===seasonNumber).length+1;setEpisodes([...episodes,{editorId:nextEditorId(),title:"",seasonNumber,episodeNumber:number,synopsis:"",thumbnailUrl:"",durationMinutes:"",videoUrl:"",videoKind:"mp4",videoQuality:"auto",airDate:"",publishAt:"",published:true,subtitles:[]}]);}
  function addSeason(){const season=Math.max(0,...episodes.map(episode=>episode.seasonNumber))+1;addEpisode(season);}
  function move(id:string,direction:-1|1){
    const from=episodes.findIndex(episode=>episode.editorId===id);if(from<0)return;const season=episodes[from].seasonNumber,indexes=episodes.map((episode,index)=>episode.seasonNumber===season?index:-1).filter(index=>index>=0),position=indexes.indexOf(from),next=position+direction;if(next<0||next>=indexes.length)return;
    const copy=[...episodes],to=indexes[next];[copy[from],copy[to]]=[copy[to],copy[from]];let number=0;setEpisodes(copy.map(episode=>episode.seasonNumber===season?{...episode,episodeNumber:++number}:episode));
  }
  function remove(id:string){const removed=episodes.find(episode=>episode.editorId===id);if(!removed)return;if(removed.id&&!confirm(`Delete Season ${removed.seasonNumber}, Episode ${removed.episodeNumber}? Save the title to permanently apply this deletion.`))return;let number=0;setEpisodes(episodes.filter(episode=>episode.editorId!==id).map(episode=>episode.seasonNumber===removed.seasonNumber?{...episode,episodeNumber:++number}:episode));}
  return <section className="admin-nested-editor wide" aria-label="Seasons and episodes">
    <div className="admin-section-title"><div><h4>Seasons &amp; episodes ({episodes.length})</h4><small>Add, reorder, or delete episodes. After deleting, click Save title below to apply it. Blank video URLs stay unavailable to viewers.</small></div><div className="admin-actions"><button type="button" disabled={episodes.length>=250} onClick={()=>addEpisode(episodes[episodes.length-1]?.seasonNumber||1)}>＋ Add episode</button><button type="button" disabled={episodes.length>=250} onClick={addSeason}>＋ Add season</button></div></div>
    <div className="episode-bulk-add"><label>Bulk add from spreadsheet<textarea value={bulkText} onChange={event=>setBulkText(event.target.value)} placeholder={'One row per episode: number, title, source URL, quality\n1, Pilot, https://media.example/video.mp4, 720p'} rows={4}/></label><div><small>Paste comma-separated or tab-separated columns: episode number, title, source URL, quality.</small><button type="button" className="button button-outline" disabled={!bulkText.trim()||episodes.length>=250} onClick={importBulkRows}>Add pasted episodes</button></div>{bulkNotice&&<p role="status">{bulkNotice}</p>}</div>
    {episodes.map((episode,index)=><article className="admin-episode-editor" key={episode.editorId}>
      <div className="admin-episode-heading"><strong>Season {episode.seasonNumber} · Episode {episode.episodeNumber}</strong><div><button type="button" disabled={!episodes.some((other,i)=>i<index&&other.seasonNumber===episode.seasonNumber)} onClick={()=>move(episode.editorId,-1)} aria-label={`Move episode ${episode.episodeNumber} up`}>↑</button><button type="button" disabled={!episodes.some((other,i)=>i>index&&other.seasonNumber===episode.seasonNumber)} onClick={()=>move(episode.editorId,1)} aria-label={`Move episode ${episode.episodeNumber} down`}>↓</button><button type="button" className="episode-delete" onClick={()=>remove(episode.editorId)} aria-label={`Delete season ${episode.seasonNumber} episode ${episode.episodeNumber}`}>Delete</button></div></div>
      <div className="admin-episode-fields"><label>Episode title<input required maxLength={160} value={episode.title} onChange={event=>update(episode.editorId,{title:event.target.value})}/></label><label>Season number<input type="number" min="1" max="30" value={episode.seasonNumber} onChange={event=>update(episode.editorId,{seasonNumber:Number(event.target.value)})}/></label><label>Episode number<input type="number" min="1" max="500" value={episode.episodeNumber} onChange={event=>update(episode.editorId,{episodeNumber:Number(event.target.value)})}/></label><label>Runtime in minutes<input type="number" min="1" max="600" value={episode.durationMinutes} onChange={event=>update(episode.editorId,{durationMinutes:event.target.value})}/></label>
        <label>Air date<input type="date" value={episode.airDate} onChange={event=>update(episode.editorId,{airDate:event.target.value})}/></label><label>Publish at<input type="datetime-local" value={episode.publishAt} onChange={event=>update(episode.editorId,{publishAt:event.target.value})}/></label><label><span>Episode visibility</span><span className="admin-inline-check"><input type="checkbox" checked={episode.published} onChange={event=>update(episode.editorId,{published:event.target.checked})}/> Published now</span></label>
        <label className="wide">Playback URL or iframe code<input type="text" inputMode="url" autoCapitalize="none" autoCorrect="off" value={episode.videoUrl} onChange={event=>{const videoUrl=event.target.value,detected=normalizeVideoSourceInput(videoUrl),autoKind=detected&&(detected.kind==="embed"||/\.(?:m3u8|mp4|m4v|webm|ogv)(?:[?#]|$)/i.test(videoUrl))?{videoKind:detected.kind}:{};update(episode.editorId,{videoUrl,...autoKind});}} placeholder="MP4/HLS URL, embed URL, or iframe code"/>{(episode.videoKind==="embed"||isLikelyEmbedInput(episode.videoUrl))&&<small>Embed detected. This will play in the page’s responsive iframe player.</small>}</label><label>Source format<select value={episode.videoKind} onChange={event=>update(episode.editorId,{videoKind:event.target.value as EpisodeInput["videoKind"]})}><option value="mp4">MP4</option><option value="hls">HLS</option><option value="embed">Embed / iframe</option></select></label><label>Playback quality<select value={episode.videoQuality||"auto"} onChange={event=>update(episode.editorId,{videoQuality:event.target.value})}><option value="auto">Auto</option><option value="480p">480p</option><option value="720p">720p</option><option value="1080p">1080p</option></select></label>
        <label className="wide">Thumbnail URL<input type="url" value={episode.thumbnailUrl} onChange={event=>update(episode.editorId,{thumbnailUrl:event.target.value})} placeholder="https://…"/>{!!assets.length&&<select aria-label={`Choose thumbnail for episode ${episode.episodeNumber}`} value={assets.some(asset=>asset.url===episode.thumbnailUrl)?episode.thumbnailUrl:""} onChange={event=>update(episode.editorId,{thumbnailUrl:event.target.value})}><option value="">Choose from media library…</option>{assets.map(asset=><option key={asset.id} value={asset.url}>{asset.filename} · {asset.role}</option>)}</select>}<small>Upload an image in Media Library with the Episode thumbnail role, then select it here.</small></label>
        <label className="wide">Episode description<textarea maxLength={1000} value={episode.synopsis} onChange={event=>update(episode.editorId,{synopsis:event.target.value})}/></label>
      </div>
      <div className="admin-subtitle-editor"><div className="admin-section-title"><div><strong>Subtitles</strong><small>Tracks are stored with this episode. Use WebVTT (.vtt) URLs; Sinhala is preferred by the player when available.</small></div><button type="button" disabled={episode.subtitles.length>=20} onClick={()=>update(episode.editorId,{subtitles:[...episode.subtitles,{language:"",label:"",fileUrl:"",kind:"subtitles",isDefault:episode.subtitles.length===0,timingOffset:0}]})}>＋ Add track</button></div>
        {episode.subtitles.map((track,trackIndex)=><div className="admin-subtitle-row" key={trackIndex}><label>Language<input required maxLength={20} value={track.language} onChange={event=>update(episode.editorId,{subtitles:episode.subtitles.map((item,i)=>i===trackIndex?{...item,language:event.target.value}:item)})}/></label><label>Label<input required maxLength={80} value={track.label} onChange={event=>update(episode.editorId,{subtitles:episode.subtitles.map((item,i)=>i===trackIndex?{...item,label:event.target.value}:item)})}/></label><label>Track URL<input required type="url" value={track.fileUrl} onChange={event=>update(episode.editorId,{subtitles:episode.subtitles.map((item,i)=>i===trackIndex?{...item,fileUrl:event.target.value}:item)})}/><small>Upload an .srt or .vtt below, or paste a public WebVTT URL.</small><input className="admin-subtitle-file" type="file" accept=".srt,.vtt,text/vtt,application/x-subrip" aria-label={`Upload subtitles for season ${episode.seasonNumber} episode ${episode.episodeNumber}`} disabled={Boolean(subtitleUpload)} onChange={event=>{const file=event.target.files?.[0];if(file)void uploadSubtitle(episode.editorId,trackIndex,file);event.currentTarget.value="";}}/>{subtitleUpload===`${episode.editorId}:${trackIndex}`&&<small role="status">Uploading and converting subtitle…</small>}</label><label>Type<select value={track.kind} onChange={event=>update(episode.editorId,{subtitles:episode.subtitles.map((item,i)=>i===trackIndex?{...item,kind:event.target.value as SubtitleInput["kind"]}:item)})}><option value="subtitles">Subtitles</option><option value="captions">Captions</option></select></label><label><span>Default track</span><span className="admin-inline-check"><input type="checkbox" checked={track.isDefault===true} onChange={event=>update(episode.editorId,{subtitles:episode.subtitles.map((item,i)=>i===trackIndex?{...item,isDefault:event.target.checked}:item)})}/> Preferred</span></label><label>Timing offset (seconds)<input type="number" min="-60" max="60" step="0.5" value={track.timingOffset??0} onChange={event=>update(episode.editorId,{subtitles:episode.subtitles.map((item,i)=>i===trackIndex?{...item,timingOffset:Number(event.target.value)}:item)})}/></label><button type="button" className="row-remove" aria-label={`Remove subtitle track ${trackIndex+1}`} onClick={()=>update(episode.editorId,{subtitles:episode.subtitles.filter((_,i)=>i!==trackIndex)})}>×</button></div>)}
        {subtitleError&&<p className="admin-error" role="alert">{subtitleError}</p>}
        {!episode.subtitles.length&&<p className="admin-muted">No subtitle tracks added.</p>}
      </div>
    </article>)}
    {!episodes.length&&<p className="admin-muted">No episodes yet. Add the first episode or a new season.</p>}
  </section>;
}

function AdminTitleTable({items,onEdit,onDelete,loadingId=""}:{items:any[];onEdit:(item:any)=>void;onDelete:(item:any)=>void;loadingId?:string}) {
  return <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Title</th><th>Type</th><th>Updated</th><th>Visibility</th><th>Actions</th></tr></thead><tbody>{items.map(item=><tr key={item.id}><td>{item.title}<div className="admin-mobile-title">{item.slug}</div></td><td>{item.type}</td><td>{item.updated_at}</td><td><span className={"status-pill "+(item.published?"live":"draft")}>{item.published?"Published":"Draft"}</span></td><td><div className="admin-user-actions"><button type="button" disabled={loadingId===item.id} onClick={()=>onEdit(item)}>{loadingId===item.id?"Loading…":"Edit"}</button><button type="button" onClick={()=>onDelete(item)}>Delete</button></div></td></tr>)}{!items.length&&<tr><td colSpan={5}>No titles yet.</td></tr>}</tbody></table></div>;
}
