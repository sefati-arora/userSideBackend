module.exports=(Sequelize,sequelize,DataTypes)=>
{
    return sequelize.define(
        "reportTable",
        {
            ...require('./core')(Sequelize,DataTypes),
            reportFrom:  
            {
                type:Sequelize.UUID,  // person get report from
                allowNull:true,
                references:
                {
                    model:"userTable",
                    key:"id"
                },
                onUpdate:"CASCADE",
                onDelete:"CASCADE"
            },
            reportTo:
            {
                 type:Sequelize.UUID,  // which one 
                allowNull:true,
                references:
                {
                    model:"userTable",
                    key:"id"
                },
                onUpdate:"CASCADE",
                onDelete:"CASCADE"
            }
        },
        {
            tableName:"reportTable"
        }
    )
}