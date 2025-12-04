import {url} from "../js/metadata.js";
const nameInput=document.getElementById("name")
const add=document.getElementById("Add")
const list=document.getElementById("list")

//creaate
add.onclick=function(){
    const namme=nameInput.value;
    fetch(`${url}.json`,{method:"POST",
        body:JSON.stringify({name})
    }).then(()=>{nameInput.value="";
    loadData();
    });
};
function loadData(){
    fetch(`${url}.json`)
    .then(res=>res.json())
    .then(data=>{
        list.innerHTML="";
        for(let key in data){
            list.inner+=`<li>${data[key].name}</li>`
        }
    });
}
loadData();