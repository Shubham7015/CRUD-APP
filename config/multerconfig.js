const multer = require('multer') ;
const path = require('path') ;
const crypto = require('crypto') ;

// set disk storage setup 

const storage = multer.diskStorage({
    destination:  (req, file, cb) => {
        cb(null, './public/images/uploads')
    },
    filename:  (req, file, cb) => {
        crypto.randomBytes(12,(err,name)=>{
            const fn = name.toString('hex')+path.extname(file.originalname)
            cb(null,fn)
        })
    }
})

// create upload and export variable

const upload = multer({storage}) ;
module.exports = upload ;